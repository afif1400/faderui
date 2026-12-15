import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { describeEntry } from "@ui-sdk/react/history";
import { axe } from "jest-axe";
import { useRef, useState } from "react";
import {
  AgentActionLog,
  type AgentActionLogProps,
  type AgentHistory,
  useAgentHistory,
} from "@/components/ui/agent-action-log";
import { NumberInput } from "@/components/ui/number-input";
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
