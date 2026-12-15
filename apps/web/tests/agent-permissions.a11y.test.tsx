import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { type AgentAction, createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { AgentConfirm, createAgentConfirm } from "@/components/ui/agent-confirm";
import {
  AgentPermissions,
  type AgentPermissionsProps,
  type AgentPolicy,
  agentPermissionKey,
  allowFromPolicy,
} from "@/components/ui/agent-permissions";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// The panel reads the page on a timer and steps wait across frames.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

type Ask = (step: AgentAction) => boolean | Promise<boolean>;

function setup({
  start = { default: "ask", rules: {} },
  ask,
  ...props
}: Partial<AgentPermissionsProps> & { start?: AgentPolicy; ask?: Ask } = {}) {
  let policy = start;
  const changes: AgentPolicy[] = [];
  const agent = createAgent({ allow: allowFromPolicy(() => policy, { ask }) });

  function Page() {
    const [credits, setCredits] = useState(0);
    const [extra, setExtra] = useState(false);
    return (
      <main>
        <div id="controls">
          <Switch aria-label="Auto deploy" />
          <Button data-agent-confirm="Charges $20" onClick={() => setCredits((n) => n + 1)}>
            Buy credits
          </Button>
          {extra ? <Switch aria-label="Late arrival" /> : null}
        </div>
        <Switch aria-label="Outside" />
        <button type="button" data-agent-hidden="" onClick={() => setExtra(true)}>
          Add one
        </button>
        <output data-testid="credits">{credits}</output>
        <AgentPermissions
          agent={agent}
          defaultPolicy={start}
          onPolicyChange={(next) => {
            policy = next;
            changes.push(next);
          }}
          {...props}
        />
      </main>
    );
  }

  const view = render(<Page />);
  const control = (name: string) =>
    view.findByRole("radiogroup", { name: `Agent access to ${name}` });
  const pick = async (name: string, choice: "Allow" | "Ask" | "Deny") =>
    fireEvent.click(within(await control(name)).getByRole("radio", { name: choice }));
  const chosen = async (name: string) =>
    within(await control(name))
      .getAllByRole("radio")
      .find((radio) => radio.getAttribute("aria-checked") === "true")?.textContent;
  const entry = () =>
    agent.snapshot().find((item) => item.component === "agent-permissions" && !item.offPage);
  const toggle = (on: boolean) =>
    agent.act({ steps: [{ ref: "Auto deploy", action: "setChecked", args: [on] }] });
  const buy = () => agent.act({ steps: [{ ref: "Buy credits", action: "press" }] });
  const isOn = () =>
    view.getByRole("switch", { name: "Auto deploy" }).getAttribute("aria-checked") === "true";
  return { ...view, agent, changes, control, pick, chosen, entry, toggle, buy, isOn };
}

const step = (over: Partial<AgentAction> = {}): AgentAction => ({
  ref: "c1",
  component: "select",
  label: "Region",
  action: "setValue",
  args: ["Mumbai"],
  ...over,
});
const context = { signal: new AbortController().signal };

describe("allowFromPolicy", () => {
  const key = agentPermissionKey({ component: "select", label: "Region" });

  test("Allow runs, Deny refuses, Ask asks, and the default covers the rest", async () => {
    const asked: string[] = [];
    const build = (policy: AgentPolicy) =>
      allowFromPolicy(policy, {
        ask: ({ label }) => {
          asked.push(label ?? "");
          return Promise.resolve(true);
        },
      });
    expect(key).toBe("select:Region");
    expect(build({ default: "deny", rules: { [key]: "allow" } })(step(), context)).toBe(true);
    expect(build({ default: "allow", rules: { [key]: "deny" } })(step(), context)).toBe(false);
    expect(build({ default: "deny", rules: {} })(step(), context)).toBe(false);
    expect(asked).toEqual([]);
    expect(await build({ default: "deny", rules: { [key]: "ask" } })(step(), context)).toBe(true);
    expect(asked).toEqual(["Region"]);
  });

  test("a marked step never runs on the policy alone", async () => {
    const marked = step({ confirm: "Moves your data" });
    const open: AgentPolicy = { default: "allow", rules: { [key]: "allow" } };
    expect(allowFromPolicy(open)(marked, context)).toBe(false);
    expect(await allowFromPolicy(open, { ask: () => false })(marked, context)).toBe(false);
    expect(await allowFromPolicy(open, { ask: () => true })(marked, context)).toBe(true);
    // Deny wins: nobody is asked about a step the person already refused.
    let asked = 0;
    const denied = allowFromPolicy(
      { default: "allow", rules: { [key]: "deny" } },
      {
        ask: () => {
          asked += 1;
          return true;
        },
      },
    );
    expect(denied(marked, context)).toBe(false);
    expect(asked).toBe(0);
  });

  test("refuses when there is nobody to ask and when a stored value is unknown", () => {
    expect(allowFromPolicy({ default: "ask", rules: {} })(step(), context)).toBe(false);
    const broken = { default: "allow", rules: { [key]: "yes" } } as unknown as AgentPolicy;
    expect(allowFromPolicy(broken)(step(), context)).toBe(false);
  });
});

describe("AgentPermissions", () => {
  test("lists what the agent can use and gives it a read-only entry", async () => {
    const { container, control, chosen, entry } = setup({
      start: { default: "allow", rules: { "switch:Auto deploy": "deny" } },
    });
    await control("Auto deploy");
    const rows = [...container.querySelectorAll('[data-slot="agent-permissions-row"]')];
    expect(rows.length).toBe(3);
    expect(rows[0]?.textContent).toContain("Switch · set checked");
    expect(await chosen("Auto deploy")).toBe("Deny");
    expect(await chosen("Outside")).toBe("Allow");
    // Marked: it asks even though the default is Allow, and Allow cannot be picked.
    expect(await chosen("Buy credits")).toBe("Ask");
    const allow = within(await control("Buy credits")).getByRole("radio", { name: "Allow" });
    expect(allow.hasAttribute("disabled") || allow.getAttribute("aria-disabled") === "true").toBe(true);

    await waitFor(() =>
      expect(entry()).toEqual({
        ref: expect.any(String),
        component: "agent-permissions",
        label: "Agent permissions",
        fallback: "allow",
        allowed: ["Outside"],
        asks: ["Buy credits"],
        denied: ["Auto deploy"],
        actions: [],
      }),
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a choice is enforced on the agent's next step", async () => {
    const { pick, toggle, isOn, changes, chosen, getByRole } = setup();
    expect((await toggle(true)).ok).toBe(false);
    expect(isOn()).toBe(false);

    await pick("Auto deploy", "Allow");
    expect(changes.at(-1)).toEqual({ default: "ask", rules: { "switch:Auto deploy": "allow" } });
    expect((await toggle(true)).ok).toBe(true);
    expect(isOn()).toBe(true);

    await pick("Auto deploy", "Deny");
    const refused = await toggle(false);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("refused");
    expect(isOn()).toBe(true);

    // A choice of its own stays when the default moves, until Reset.
    await pick("everything else", "Allow");
    await waitFor(async () => expect(await chosen("Outside")).toBe("Allow"));
    expect(await chosen("Auto deploy")).toBe("Deny");
    fireEvent.click(getByRole("button", { name: "Reset" }));
    await waitFor(async () => expect(await chosen("Auto deploy")).toBe("Ask"));
    expect(changes.at(-1)).toEqual({ default: "ask", rules: {} });
  });

  test("Ask and marked controls reach Agent Confirm", async () => {
    const confirm = createAgentConfirm();
    const agent = createAgent({
      allow: allowFromPolicy({ default: "allow", rules: {} }, { ask: confirm.ask }),
    });
    const pressed: string[] = [];
    const { findByText, getByRole } = render(
      <main>
        <Button data-agent-confirm="Charges $20" onClick={() => pressed.push("buy")}>
          Buy credits
        </Button>
        <AgentConfirm controller={confirm} />
      </main>,
    );
    const turn = agent.act({ steps: [{ ref: "Buy credits", action: "press" }] });
    await findByText("Charges $20");
    expect(pressed).toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 450));
    fireEvent.click(getByRole("button", { name: "Allow" }));
    expect((await turn).ok).toBe(true);
    expect(pressed).toEqual(["buy"]);
  });

  test("no agent can widen its own access", async () => {
    const { control, entry, changes, buy, getByTestId, agent } = setup({
      start: { default: "deny", rules: {} },
      ask: () => true,
    });
    await control("Auto deploy");
    // A second bridge that allows itself everything still cannot reach the controls.
    const other = createAgent({ allow: () => true });
    expect(
      other.snapshot().some(({ label }) => label === "Reset" || label?.startsWith("Agent access")),
    ).toBe(false);
    for (const attempt of [
      { ref: "Agent access to Auto deploy", action: "setValue", args: ["allow"] },
      { ref: "Agent access to everything else", action: "setValue", args: ["allow"] },
      { ref: "Agent permissions", action: "press", args: ["Reset"] },
      { ref: "Agent permissions", action: "setValue", args: ["allow"] },
    ]) {
      expect((await other.act({ steps: [attempt] })).ok).toBe(false);
      expect((await agent.act({ steps: [attempt] })).ok).toBe(false);
    }
    expect(changes).toEqual([]);
    expect(entry()?.fallback).toBe("deny");
    expect((await buy()).ok).toBe(false);
    expect(getByTestId("credits").textContent).toBe("0");
  });

  test("follows the page, stays inside `within`, and works with arrow keys", async () => {
    const { control, queryAllByRole, getByText, changes } = setup({
      within: () => document.querySelector("#controls"),
    });
    const group = await control("Auto deploy");
    expect(queryAllByRole("radiogroup", { name: "Agent access to Outside" }).length).toBe(0);
    fireEvent.click(getByText("Add one"));
    await control("Late arrival");

    const ask = within(group).getByRole("radio", { name: "Ask" });
    ask.focus();
    fireEvent.keyDown(ask, { key: "ArrowRight" });
    await waitFor(() =>
      expect(changes.at(-1)?.rules).toEqual({ "switch:Auto deploy": "deny" }),
    );
  });

  test("a controlled policy changes only through its owner", async () => {
    const { pick, changes, chosen } = setup({ policy: { default: "ask", rules: {} } });
    await pick("Auto deploy", "Deny");
    expect(changes.at(-1)?.rules).toEqual({ "switch:Auto deploy": "deny" });
    expect(await chosen("Auto deploy")).toBe("Ask");
  });
});
