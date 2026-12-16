import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useRef, useState } from "react";
import { type AgentStatus, AgentStatusBar } from "@/components/ui/agent-status-bar";
import { Switch } from "@/components/ui/switch";

afterEach(cleanup);

const bar = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="agent-status-bar"]') as HTMLElement;
const live = (container: HTMLElement) => container.querySelector<HTMLElement>("[role=status]");

/** An app that runs a two-step turn and ends it from `onStop`, as the docs describe. */
function Turn({ onResult }: { onResult?: (result: { ok: boolean; done: number }) => void }) {
  const [status, setStatus] = useState<AgentStatus>("idle");
  const controller = useRef(new AbortController());
  const answer = useRef<(yes: boolean) => void>(() => {});
  const run = async () => {
    setStatus("working");
    const agent = createAgent({
      // The second step waits for a person who never answers.
      allow: ({ label }) => {
        if (label !== "Publish") return true;
        setStatus("waiting");
        return new Promise<boolean>((resolve) => {
          answer.current = resolve;
        });
      },
    });
    const result = await agent.act(
      {
        steps: [
          { ref: "Draft", action: "setChecked", args: [true] },
          { ref: "Publish", action: "setChecked", args: [true] },
        ],
      },
      { signal: controller.current.signal },
    );
    setStatus(result.ok ? "done" : "stopped");
    onResult?.({ ok: result.ok, done: result.steps.length });
  };
  return (
    <div>
      <AgentStatusBar status={status} activity="Publishing the page" onStop={() => controller.current.abort()} />
      <Switch aria-label="Draft" />
      <Switch aria-label="Publish" />
      <button type="button" onClick={run}>
        Run
      </button>
      <button type="button" onClick={() => answer.current(true)}>
        Answer
      </button>
    </div>
  );
}

describe("AgentStatusBar", () => {
  test("has its own snapshot entry, and the stop action ends a running turn only", async () => {
    const agent = createAgent();
    const entry = () => agent.snapshot().find((item) => item.component === "agent-status-bar");
    const stop = () => act(() => agent.act({ steps: [{ ref: "Agent status", action: "stop" }] }));

    function App() {
      const [status, setStatus] = useState<AgentStatus>("working");
      return <AgentStatusBar status={status} activity="Setting Region to Europe" onStop={() => setStatus("stopped")} />;
    }
    const { container, queryByRole } = render(<App />);
    expect(entry()).toMatchObject({
      component: "agent-status-bar",
      label: "Agent status",
      actions: ["stop"],
      status: "working",
      activity: "Setting Region to Europe",
    });

    expect((await stop()).ok).toBe(true);
    expect(bar(container).getAttribute("data-status")).toBe("stopped");
    expect(live(container)?.textContent).toBe("Stopped. Setting Region to Europe");
    expect(entry()).toMatchObject({ status: "stopped" });
    await waitFor(() => expect(queryByRole("button", { name: "Stop" }) === null).toBe(true));

    const refused = await stop();
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("Nothing to stop: the agent is stopped.");
  });

  test("Stop aborts a real turn: the waiting step is cancelled and the finished one stays", async () => {
    const results: { ok: boolean; done: number }[] = [];
    const { container, getByRole } = render(<Turn onResult={(result) => results.push(result)} />);
    fireEvent.click(getByRole("button", { name: "Run" }));
    await waitFor(() => expect(bar(container).getAttribute("data-status")).toBe("waiting"));

    fireEvent.click(getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(bar(container).getAttribute("data-status")).toBe("stopped"));
    expect(results).toEqual([{ ok: false, done: 1 }]);
    expect(getByRole("switch", { name: "Draft" }).getAttribute("aria-checked")).toBe("true");

    // An answer that comes after Stop changes nothing.
    fireEvent.click(getByRole("button", { name: "Answer" }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(getByRole("switch", { name: "Publish" }).getAttribute("aria-checked")).toBe("false");
  });

  test("passes axe in every status and says each one", async () => {
    const said: Record<AgentStatus, string> = {
      idle: "Ready",
      working: "Working. Reading the page",
      waiting: "Waiting for you. Reading the page",
      stopped: "Stopped. Reading the page",
      done: "Done. Reading the page",
    };
    const { container, rerender, queryByRole } = render(<AgentStatusBar status="idle" onStop={() => {}} showElapsed />);
    for (const status of Object.keys(said) as AgentStatus[]) {
      rerender(
        <AgentStatusBar
          status={status}
          activity={status === "idle" ? undefined : "Reading the page"}
          onStop={() => {}}
          showElapsed
        />,
      );
      expect(live(container)?.textContent).toBe(said[status]);
      const running = status === "working" || status === "waiting";
      await waitFor(() => expect(queryByRole("button", { name: "Stop" }) !== null).toBe(running));
      expect((await axe(container)).violations).toEqual([]);
    }
    expect(container.querySelector("time")?.getAttribute("datetime")).toBe("PT0S");
  });

  test("keeps a keyboard user's place when the focused control leaves", async () => {
    const stops: string[] = [];
    const props = { onStop: () => stops.push("stop") };
    const approve = <button type="button">Approve</button>;
    const { container, getByRole, rerender } = render(
      <AgentStatusBar status="waiting" {...props}>
        {approve}
      </AgentStatusBar>,
    );
    getByRole("button", { name: "Approve" }).focus();
    rerender(<AgentStatusBar status="working" {...props} />);
    expect(document.activeElement).toBe(bar(container));
    expect(bar(container).getAttribute("tabindex")).toBe("-1");

    const stop = getByRole("button", { name: "Stop" });
    stop.focus();
    fireEvent.click(stop);
    expect(stops).toEqual(["stop"]);
    rerender(<AgentStatusBar status="done" {...props} />);
    expect(document.activeElement).toBe(bar(container));
  });

  test("shows no Stop without onStop, and can leave activities to the Agent Cursor", async () => {
    const agent = createAgent();
    const { container, queryByRole } = render(
      <AgentStatusBar status="working" activity="Reading the page" announceActivity={false} labels={{ working: "Busy" }} />,
    );
    expect(queryByRole("button")).toBeNull();
    expect(live(container)?.textContent).toBe("Busy");
    const refused = await act(() => agent.act({ steps: [{ ref: "Agent status", action: "stop" }] }));
    expect(refused.ok).toBe(false);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("the time is the whole turn's, also when it is shown halfway or after the end", () => {
    const now = spyOn(performance, "now");
    try {
      const time = (container: HTMLElement) => container.querySelector("time")?.textContent;
      now.mockReturnValue(1_000);
      const { container, rerender } = render(<AgentStatusBar status="working" />);
      expect(time(container)).toBeUndefined();
      now.mockReturnValue(66_000);
      rerender(<AgentStatusBar status="waiting" showElapsed />);
      expect(time(container)).toBe("1:05");

      rerender(<AgentStatusBar status="waiting" />);
      now.mockReturnValue(71_000);
      rerender(<AgentStatusBar status="done" />);
      now.mockReturnValue(99_000);
      rerender(<AgentStatusBar status="done" showElapsed />);
      expect([...container.querySelectorAll("time")].at(-1)?.textContent).toBe("1:10");

      // The next turn starts from zero.
      rerender(<AgentStatusBar status="working" showElapsed />);
      expect([...container.querySelectorAll("time")].map((el) => el.textContent)).toContain("0:00");
    } finally {
      now.mockRestore();
    }
  });
});
