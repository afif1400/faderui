import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { definePrimitive } from "@ui-sdk/core";
import { type AgentAction, createAgent, registerTools } from "@ui-sdk/react/agent";
import { describeEntry } from "@ui-sdk/react/history";
import { createParts } from "@ui-sdk/react/primitive";
import { axe } from "jest-axe";
import { useRef, useState } from "react";
import {
  AgentActionLog,
  type AgentActionLogProps,
  type AgentHistory,
  allowWithLog,
  useAgentHistory,
} from "@/components/ui/agent-action-log";
import { createAgentConfirm } from "@/components/ui/agent-confirm";
import { allowFromPolicy } from "@/components/ui/agent-permissions";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { NumberInput, NumberInputControl } from "@/components/ui/number-input";
import { Switch } from "@/components/ui/switch";

type Agent = ReturnType<typeof createAgent>;

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// The history restores values over several frames, outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

/**
 * Enter on a native button as a browser sends it: the key, then the click it
 * makes. Marked trusted, since UI SDK reports an untrusted event as the app's.
 */
function pressEnter(button: HTMLElement) {
  for (const event of [
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    new MouseEvent("click", { detail: 0, bubbles: true, cancelable: true }),
    new KeyboardEvent("keyup", { key: "Enter", bubbles: true }),
  ]) {
    Object.defineProperty(event, "isTrusted", { value: true });
    button.dispatchEvent(event);
  }
}

let history: AgentHistory | null = null;

function Page({
  agent,
  sources,
  onRestore,
}: {
  agent: Agent;
  sources?: string[];
  onRestore?: AgentActionLogProps["onRestore"];
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [locked, setLocked] = useState(false);
  history = useAgentHistory(agent, { within: () => panel.current });
  return (
    <main>
      <div ref={panel}>
        <Switch
          aria-label="Email alerts"
          disabled={locked}
          onCheckedChange={(_checked, details) => sources?.push(details.source)}
        />
        <Switch aria-label="Weekly summary" />
      </div>
      <button type="button" onClick={() => setLocked(true)}>
        Lock alerts
      </button>
      <AgentActionLog history={history} onRestore={onRestore} />
    </main>
  );
}

function setup(props?: Omit<Parameters<typeof Page>[0], "agent">) {
  const agent = createAgent();
  const view = render(<Page agent={agent} {...props} />);
  const rows = () =>
    [...view.container.querySelectorAll<HTMLElement>('[data-slot="agent-action-log-row"]')];
  const set = (ref: string, on: boolean) =>
    agent.act({ steps: [{ ref, action: "setChecked", args: [on] }] });
  const entry = () =>
    agent.snapshot().find((item) => item.component === "agent-action-log" && !item.offPage);
  return { ...view, agent, rows, set, entry };
}

describe("AgentActionLog", () => {
  test("lists each change as describeEntry words it, and gives the agent its own entry", async () => {
    const { container, getByText, getByRole, rows, set, entry } = setup();
    await waitFor(() => expect(history).not.toBeNull());
    expect(getByText("Nothing has changed yet")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    const weekly = getByRole("switch", { name: "Weekly summary" });
    await set("Email alerts", true);
    pressEnter(weekly);
    // An untrusted click is code, not a person: the third kind of author.
    fireEvent.click(weekly);
    await waitFor(() => expect(rows().length).toBe(3));

    const entries = history?.entries() ?? [];
    expect(rows().map((row) => row.dataset.actor)).toEqual(["agent", "person", "app"]);
    expect(rows().slice(0, 2).map((row) => row.textContent)).toEqual(
      entries.slice(0, 2).map(describeEntry),
    );
    // describeEntry only knows "Agent" and "You"; the log names the app too.
    expect(rows()[2]?.textContent).toBe("The app set Weekly summary to false");
    expect((await axe(container)).violations).toEqual([]);

    expect(entry()).toEqual({
      ref: expect.any(String),
      component: "agent-action-log",
      label: "Activity",
      changes: 3,
      applied: 3,
      agentChanges: 1,
      actions: ["undoAgentChanges"],
    });
  });

  test("a person undoes only the agent's changes, and the restore reports the person", async () => {
    const sources: string[] = [];
    const { getByRole, rows, set } = setup({ sources });
    const alerts = getByRole("switch", { name: "Email alerts" });
    const weekly = getByRole("switch", { name: "Weekly summary" });
    const undo = getByRole("button", { name: "Undo the agent's changes" });
    expect(undo.getAttribute("aria-disabled")).toBe("true");

    await set("Email alerts", true);
    pressEnter(weekly);
    await waitFor(() => expect(undo.hasAttribute("aria-disabled")).toBe(false));

    undo.focus();
    pressEnter(undo);
    await waitFor(() => expect(alerts.getAttribute("aria-checked")).toBe("false"));
    expect(weekly.getAttribute("aria-checked")).toBe("true");
    expect(sources).toEqual(["agent", "keyboard"]);

    await waitFor(() => expect(rows()[0]?.hasAttribute("data-reverted")).toBe(true));
    expect(rows()[0]?.textContent).toContain("Undone");
    expect(rows()[1]?.hasAttribute("data-reverted")).toBe(false);
    // Nothing left to undo, and the button keeps focus.
    expect(undo.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(undo);
  });

  test("steps back and forward through the history, passing over undone rows", async () => {
    const { getByRole, rows, set, entry } = setup();
    const alerts = getByRole("switch", { name: "Email alerts" });
    const weekly = getByRole("switch", { name: "Weekly summary" });
    await set("Weekly summary", true);
    pressEnter(alerts);
    await waitFor(() => expect(rows().length).toBe(2));

    const back = getByRole("button", { name: "Step back" });
    const forward = getByRole("button", { name: "Step forward" });
    pressEnter(back);
    await waitFor(() => expect(alerts.getAttribute("aria-checked")).toBe("false"));
    expect(rows()[1]?.textContent).toContain("Stepped back");
    expect(entry()).toMatchObject({ changes: 2, applied: 1 });

    pressEnter(forward);
    await waitFor(() => expect(alerts.getAttribute("aria-checked")).toBe("true"));
    expect(rows()[1]?.hasAttribute("data-ahead")).toBe(false);

    // The agent's row is undone, so one press back moves the person's change.
    pressEnter(getByRole("button", { name: "Undo the agent's changes" }));
    await waitFor(() => expect(weekly.getAttribute("aria-checked")).toBe("false"));
    await waitFor(() => expect(rows()[0]?.hasAttribute("data-reverted")).toBe(true));
    pressEnter(back);
    await waitFor(() => expect(alerts.getAttribute("aria-checked")).toBe("false"));
    expect(back.getAttribute("aria-disabled")).toBe("true");
  });

  test("names the changes that could not be put back", async () => {
    const reports: string[][] = [];
    const { container, getByRole, set } = setup({
      onRestore: (failed) => reports.push(failed.map((change) => change.key)),
    });
    const alerts = getByRole("switch", { name: "Email alerts" });
    await set("Email alerts", true);
    await set("Weekly summary", true);
    fireEvent.click(getByRole("button", { name: "Lock alerts" }));
    await waitFor(() => expect(alerts.hasAttribute("disabled")).toBe(true));
    pressEnter(getByRole("button", { name: "Undo the agent's changes" }));

    const notice = await waitFor(() => {
      const found = container.querySelector<HTMLElement>('[data-slot="agent-action-log-notice"]');
      if (!found) throw new Error("No notice yet");
      return found;
    });
    expect(notice.textContent).toBe("Could not put back: Email alerts");
    expect(alerts.getAttribute("aria-checked")).toBe("true");
    expect(getByRole("switch", { name: "Weekly summary" }).getAttribute("aria-checked")).toBe("false");
    expect(reports).toEqual([["checked"]]);
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(within(notice).getByRole("button", { name: "Dismiss" }));
    await waitFor(() =>
      expect(container.querySelectorAll('[data-slot="agent-action-log-notice"]').length).toBe(0),
    );
  });

  test("the agent can undo its own changes but never reaches the step buttons", async () => {
    const { agent, getByRole, rows, set } = setup();
    const alerts = getByRole("switch", { name: "Email alerts" });
    await set("Email alerts", true);
    pressEnter(getByRole("switch", { name: "Weekly summary" }));
    await waitFor(() => expect(rows().length).toBe(2));

    expect(agent.snapshot().some((item) => item.component === "button")).toBe(false);
    const press = await agent.act({ steps: [{ ref: "Step back", action: "press" }] });
    expect(press.ok).toBe(false);
    const step = await agent.act({ steps: [{ ref: "Activity", action: "step", args: [-1] }] });
    expect(step.ok).toBe(false);
    expect(alerts.getAttribute("aria-checked")).toBe("true");

    const undo = await agent.act({ steps: [{ ref: "Activity", action: "undoAgentChanges" }] });
    expect(undo.ok).toBe(true);
    await waitFor(() => expect(alerts.getAttribute("aria-checked")).toBe("false"));
    expect(getByRole("switch", { name: "Weekly summary" }).getAttribute("aria-checked")).toBe("true");
    await waitFor(() => expect(rows()[0]?.hasAttribute("data-reverted")).toBe(true));
    const again = await agent.act({ steps: [{ ref: "Activity", action: "undoAgentChanges" }] });
    expect(again.steps[0]?.result).toBe("The agent has no changes to undo.");
  });

  test("a value the agent may not read stays out of the row", async () => {
    const agent = createAgent();
    function Private() {
      const recorder = useAgentHistory(agent);
      return (
        <>
          <div data-agent-secret="">
            <NumberInput aria-label="Salary" defaultValue={10} />
          </div>
          <AgentActionLog history={recorder} />
        </>
      );
    }
    const { container } = render(<Private />);
    await agent.act({ steps: [{ ref: "Salary", action: "setValue", args: [90] }] });
    await waitFor(() => expect(container.textContent).toContain("Agent set Salary to a private value"));
    expect(container.querySelector("ol")?.textContent).not.toContain("90");
  });
});

type Allow = NonNullable<Parameters<typeof allowWithLog>[0]>;

const bell = definePrimitive({
  name: "bell",
  options: {},
  state: () => ({}),
  api: () => ({ ringTwice: () => "Rang." }),
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ["ringTwice"] },
});
const { Root: Bell } = createParts(bell, { root: "section" });

/** A press with a `within` around the panel, as the demo uses it. */
function setupPress(rule?: Allow, options: { timeout?: number } = {}) {
  const pressed: string[] = [];
  const steps = allowWithLog(rule);
  const agent = createAgent({ allow: steps, ...options });
  function Panel() {
    const panel = useRef<HTMLDivElement>(null);
    const [muted, setMuted] = useState(false);
    history = useAgentHistory(agent, { within: () => panel.current, steps });
    return (
      <main>
        <div ref={panel}>
          <Button data-agent-confirm="Charges $20 to your card" onClick={() => pressed.push("credits")}>
            Buy credits
          </Button>
          <Button onClick={() => pressed.push("sync")}>Sync now</Button>
          <Button onClick={() => setMuted(true)}>Mute all</Button>
          <Switch aria-label="Email alerts" />
          <Switch aria-label="Muted" checked={muted} onCheckedChange={setMuted} />
          <Menu>
            <MenuTrigger>Project</MenuTrigger>
            <MenuContent>
              <MenuItem>Mark archived</MenuItem>
              <MenuItem>Rename</MenuItem>
            </MenuContent>
          </Menu>
          <Bell aria-label="Front door" />
          <Field>
            <FieldLabel>Seats</FieldLabel>
            <NumberInput defaultValue={3}>
              <NumberInputControl />
            </NumberInput>
          </Field>
          <Button data-agent-secret="" onClick={() => pressed.push("copy")}>
            Copy 4242
          </Button>
          <section data-agent-hidden="">
            <Button onClick={() => pressed.push("hidden")}>Show recovery codes</Button>
          </section>
          <Button onClick={() => pressed.push("key")}>
            Rotate key <span data-agent-hidden="">sk-live-99</span>
          </Button>
        </div>
        <Button onClick={() => pressed.push("outside")}>Outside the panel</Button>
        <AgentActionLog history={history} />
      </main>
    );
  }
  const view = render(<Panel />);
  const rows = () =>
    [...view.container.querySelectorAll<HTMLElement>('[data-slot="agent-action-log-row"]')];
  const texts = () => rows().map((row) => row.textContent);
  const press = (ref: string, signal?: AbortSignal) =>
    agent.act({ steps: [{ ref, action: "press" }] }, { signal });
  const set = (ref: string, on: boolean) =>
    agent.act({ steps: [{ ref, action: "setChecked", args: [on] }] });
  const entry = () =>
    agent.snapshot().find((item) => item.component === "agent-action-log" && !item.offPage);
  return { ...view, agent, steps, pressed, rows, texts, press, set, entry };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));
const FIXED = "Cannot be undone";

describe("AgentActionLog with allowWithLog", () => {
  test("a press is a row in order with the changes, marked as not undoable, and left out of the counts", async () => {
    const { container, getByRole, set, press, texts, rows, entry } = setupPress();
    await set("Email alerts", true);
    expect((await press("Sync now")).ok).toBe(true);
    await waitFor(() => expect(rows().length).toBe(2));
    expect(container.querySelector("output")?.textContent).toBe("Agent pressed Sync now");
    await set("Muted", true);
    await waitFor(() =>
      expect(texts()).toEqual([
        "Agent set Email alerts to true",
        `Agent pressed Sync now${FIXED}`,
        "Agent set Muted to true",
      ]),
    );
    expect(rows()[1]?.dataset.actor).toBe("agent");
    expect(entry()).toMatchObject({ changes: 2, applied: 2, agentChanges: 2 });
    expect((await axe(container)).violations).toEqual([]);

    // Presses outside `within`, and a person's own, are not in this log.
    await press("Outside the panel");
    pressEnter(getByRole("button", { name: "Sync now" }));
    await settle();
    expect(rows().length).toBe(3);
  });

  test("stepping and undoing move the changes around a press and leave its row alone", async () => {
    const { getByRole, set, press, rows, texts, entry } = setupPress();
    const alerts = getByRole("switch", { name: "Email alerts" });
    const back = getByRole("button", { name: "Step back" });
    const undo = getByRole("button", { name: "Undo the agent's changes" });
    await press("Sync now");
    await waitFor(() => expect(rows().length).toBe(1));
    // Only a press so far: there is nothing to undo, and the buttons say so.
    expect(undo.getAttribute("aria-disabled")).toBe("true");
    expect(back.getAttribute("aria-disabled")).toBe("true");

    await set("Email alerts", true);
    await press("Sync now");
    await waitFor(() => expect(rows().length).toBe(3));
    pressEnter(back);
    await waitFor(() => expect(alerts.getAttribute("aria-checked")).toBe("false"));
    expect(rows().map((row) => row.hasAttribute("data-ahead"))).toEqual([false, true, false]);

    // A new change drops the row that was stepped back over, and no press.
    await set("Muted", true);
    await waitFor(() =>
      expect(texts()).toEqual([
        `Agent pressed Sync now${FIXED}`,
        `Agent pressed Sync now${FIXED}`,
        "Agent set Muted to true",
      ]),
    );
    pressEnter(undo);
    await waitFor(() => expect(rows()[2]?.hasAttribute("data-reverted")).toBe(true));
    expect(rows()[0]?.hasAttribute("data-reverted")).toBe(false);
    expect(rows()[0]?.textContent).not.toContain("Undone");
    expect(entry()).toMatchObject({ changes: 1, applied: 1, agentChanges: 0 });
  });

  test("what a press changes gets its own row, and a press inside a menu names the real button", async () => {
    const { agent, press, texts, getByRole } = setupPress();
    await agent.act({ steps: [{ ref: "Project", action: "press", args: ["Mark as archived"] }] });
    await press("Mute all");
    await agent.act({ steps: [{ ref: "Front door", action: "ringTwice" }] });
    // This action does set a value, so it is an ordinary row that can be undone.
    await agent.act({ steps: [{ ref: "Seats", action: "increment" }] });
    expect(getByRole("switch", { name: "Muted" }).getAttribute("aria-checked")).toBe("true");
    await waitFor(() =>
      expect(texts()).toEqual([
        `Agent pressed “Mark archived” in Project${FIXED}`,
        `Agent pressed Mute all${FIXED}`,
        `Agent asked for ring twice on Front door${FIXED}`,
        "Agent set Seats to 4",
      ]),
    );
  });

  test("a refused, cancelled or timed out press gets no row", async () => {
    const answers: ((allowed: boolean) => void)[] = [];
    const { press, pressed, rows } = setupPress(
      () => new Promise<boolean>((resolve) => answers.push(resolve)),
      { timeout: 150 },
    );
    const refused = press("Buy credits");
    await waitFor(() => expect(answers.length).toBe(1));
    expect(rows().length).toBe(0);
    answers[0]?.(false);
    expect((await refused).ok).toBe(false);

    const controller = new AbortController();
    const cancelled = press("Buy credits", controller.signal);
    await waitFor(() => expect(answers.length).toBe(2));
    controller.abort();
    expect((await cancelled).ok).toBe(false);
    // A late answer to a question nobody waits for changes nothing.
    answers[1]?.(true);

    expect((await press("Buy credits")).error?.message).toContain("No answer");
    await settle();
    expect(pressed).toEqual([]);
    expect(rows().length).toBe(0);

    const allowed = press("Buy credits");
    await waitFor(() => expect(answers.length).toBe(4));
    answers[3]?.(true);
    expect((await allowed).ok).toBe(true);
    await waitFor(() => expect(rows().length).toBe(1));
  });

  test("a press allowed here but refused by a later rule gets no row", async () => {
    const { agent, getByRole, pressed, rows } = setupPress(() => true);
    // The browser's own agent: `registerTools` asks its rule after the bridge's.
    const tools = new Map<string, (input: unknown, context: object) => Promise<{ ok: boolean }>>();
    const page = document as { modelContext?: unknown };
    page.modelContext = {
      registerTool: async ({ name, execute }: { name: string; execute: (input: unknown, context: object) => Promise<{ ok: boolean }> }) => {
        tools.set(name, execute);
      },
    };
    const unregister = registerTools(agent, { allow: () => false });
    delete page.modelContext;

    const result = await tools.get("act")?.({ steps: [{ ref: "Sync now", action: "press" }] }, {});
    expect(result?.ok).toBe(false);
    // The app's own code presses the button later. That is not the agent either.
    getByRole("button", { name: "Sync now" }).click();
    await settle();
    unregister();
    expect(pressed).toEqual(["sync"]);
    expect(rows().length).toBe(0);
  });

  test("private and hidden text stays out of a press row", async () => {
    const { container, press, pressed, texts } = setupPress(() => true);
    await press("Copy 4242");
    expect((await press("Show recovery codes")).ok).toBe(false);
    await press("Rotate key");
    await waitFor(() =>
      expect(texts()).toEqual([
        `Agent pressed a private control${FIXED}`,
        `Agent pressed Rotate key${FIXED}`,
      ]),
    );
    expect(pressed).toEqual(["copy", "key"]);
    const log = container.querySelector('[data-slot="agent-action-log"]');
    expect(log?.textContent).not.toMatch(/4242|recovery|sk-live/);
  });
});

describe("allowWithLog", () => {
  const step: AgentAction = { ref: "c1", component: "button", label: "Save", action: "press", args: [] };

  test("hands the rule the same step and context, and returns its answer untouched", async () => {
    const context = { signal: new AbortController().signal };
    const given: unknown[][] = [];
    const answers: (boolean | Promise<boolean>)[] = [true, false, Promise.resolve(true)];
    for (const answer of answers) {
      const allow = allowWithLog((...args) => {
        given.push(args);
        return answer;
      });
      // A listener that answers changes nothing.
      allow.subscribe(() => true);
      expect(allow(step, context)).toBe(answer);
    }
    for (const [gotStep, gotContext] of given) {
      expect(gotStep).toBe(step);
      expect(gotContext).toBe(context);
    }
    const failure = new Error("offline");
    expect(() =>
      allowWithLog(() => {
        throw failure;
      })(step, context),
    ).toThrow(failure);
    await expect(allowWithLog(() => Promise.reject(failure))(step, context)).rejects.toBe(failure);
  });

  test("without a rule, a marked step fails as it does on a bridge without allow", async () => {
    const { press, pressed, rows } = setupPress();
    const marked = await press("Buy credits");
    const bare = await createAgent().act({ steps: [{ ref: "Buy credits", action: "press" }] });
    expect(marked.ok).toBe(false);
    expect(marked.error?.message).toContain('Needs a person: "Charges $20 to your card"');
    expect(marked.error?.message).toBe(bare.error?.message as string);
    await settle();
    expect(pressed).toEqual([]);
    expect(rows().length).toBe(0);
  });

  test("wraps Agent Confirm and an Agent Permissions policy without loosening them", async () => {
    const confirm = createAgentConfirm();
    const { press, pressed, texts } = setupPress(
      allowFromPolicy({ default: "allow", rules: { "button:Mute all": "deny" } }, { ask: confirm.ask }),
    );
    expect((await press("Mute all")).ok).toBe(false);
    const bought = press("Buy credits");
    await waitFor(() => expect(confirm.requests().length).toBe(1));
    expect(pressed).toEqual([]);
    confirm.requests()[0]?.answer(true);
    expect((await bought).ok).toBe(true);
    await waitFor(() => expect(texts()).toEqual([`Agent pressed Buy credits${FIXED}`]));
  });
});
