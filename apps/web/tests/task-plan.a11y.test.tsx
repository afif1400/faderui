import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { TaskPlan, type TaskPlanStatus, type TaskPlanStep } from "@/components/ui/task-plan";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// Rows leave through Motion's exit and a status request waits on the app's
// next render, both across frames outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

const STEPS: TaskPlanStep[] = [
  { id: "read", title: "Read the session store", status: "done" },
  {
    id: "cache",
    title: "Move reads to the cache layer",
    status: "in-progress",
    steps: [
      { id: "cache-get", title: "Wrap get()", status: "done" },
      { id: "cache-set", title: "Wrap set()", status: "in-progress" },
    ],
  },
  { id: "legacy", title: "Keep old keys readable", status: "pending" },
  { id: "bench", title: "Run the benchmark", status: "skipped" },
  { id: "tests", title: "Run the tests", status: "failed", detail: "2 tests failed in store.test.ts" },
];

/** Rows leave through Motion's exit, which runs on real frames. */
const leave = () => new Promise((resolve) => setTimeout(resolve, 400));

const planEntry = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().find((item) => item.component === "task-plan" && !item.offPage);

describe("TaskPlan", () => {
  test("passes axe, says each status in words, and folds finished steps from the keyboard", async () => {
    const { container, getByRole, queryByText } = render(<TaskPlan title="Cache migration" steps={STEPS} />);
    expect((await axe(container)).violations).toEqual([]);
    const plan = getByRole("group", { name: "Cache migration" });
    expect(plan.textContent).toContain("Read the session store, Done");
    expect(plan.textContent).toContain("Run the tests, Failed");
    expect(plan.textContent).toContain("Run the benchmark, Skipped");
    // Leaves only: read, get, set, legacy, bench, tests. Done and skipped count as finished.
    expect(plan.textContent).toContain("3 of 6 steps finished");

    const toggle = getByRole("button", { name: "Hide finished" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    toggle.focus();
    await act(async () => fireEvent.click(toggle));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.textContent).toContain("Show 3 finished");
    await leave();
    expect(queryByText("Read the session store")).toBe(null);
    expect(queryByText("Wrap get()")).toBe(null);
    // The running parent and its running child stay.
    expect(queryByText("Wrap set()")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
  });

  test("an agent reads the steps and their states, and folds and unfolds", async () => {
    const agent = createAgent();
    const { queryByText } = render(<TaskPlan steps={STEPS} />);
    expect(planEntry(agent) as unknown).toEqual({
      ref: expect.any(String),
      component: "task-plan",
      label: "Plan",
      steps: [
        { id: "read", title: "Read the session store", status: "done", depth: 0 },
        { id: "cache", title: "Move reads to the cache layer", status: "in-progress", depth: 0 },
        { id: "cache-get", title: "Wrap get()", status: "done", depth: 1 },
        { id: "cache-set", title: "Wrap set()", status: "in-progress", depth: 1 },
        { id: "legacy", title: "Keep old keys readable", status: "pending", depth: 0 },
        { id: "bench", title: "Run the benchmark", status: "skipped", depth: 0 },
        { id: "tests", title: "Run the tests", status: "failed", depth: 0 },
      ],
      progress: { done: 3, failed: 1, total: 6, percent: 50 },
      folded: false,
      actions: ["fold", "unfold"],
    });

    const folded = await act(() => agent.act({ steps: [{ ref: "Plan", action: "fold" }] }));
    expect(folded.ok).toBe(true);
    await leave();
    expect(queryByText("Read the session store")).toBe(null);
    expect(planEntry(agent)).toMatchObject({ folded: true });

    const again = await act(() => agent.act({ steps: [{ ref: "Plan", action: "fold" }] }));
    expect(again.ok).toBe(false);
    expect(again.error?.message).toContain("already hides");

    await act(() => agent.act({ steps: [{ ref: "Plan", action: "unfold" }] }));
    expect(queryByText("Read the session store")).toBeTruthy();
  });

  test("an agent cannot mark steps done unless the app allows it", async () => {
    const agent = createAgent();
    const { getByText, rerender } = render(<TaskPlan steps={STEPS} />);
    const refused = await act(() =>
      agent.act({ steps: [{ ref: "Plan", action: "setStatus", args: ["legacy", "done"] }] }),
    );
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("takes no setStatus");
    expect(getByText("Keep old keys readable").textContent).toContain("Pending");

    // A prop without a handler still offers nothing.
    rerender(<TaskPlan steps={STEPS} allowAgentStatus />);
    expect(planEntry(agent)?.actions).toEqual(["fold", "unfold"]);
  });

  test("with the app's leave, an agent's status change goes through the app, which can refuse it", async () => {
    const agent = createAgent();
    const asked: [string, TaskPlanStatus][] = [];
    function App() {
      const [steps, setSteps] = useState(STEPS);
      return (
        <TaskPlan
          steps={steps}
          allowAgentStatus
          onStepStatusChange={(id, status) => {
            asked.push([id, status]);
            // The app only lets the agent start or skip work, never finish it.
            if (status === "done") return;
            setSteps((now) => now.map((step) => (step.id === id ? { ...step, status } : step)));
          }}
        />
      );
    }
    const { getByText, getByRole } = render(<App />);
    expect(planEntry(agent)?.actions).toEqual(["fold", "unfold", "setStatus"]);

    const started = await agent.act({ steps: [{ ref: "Plan", action: "setStatus", args: ["legacy", "in-progress"] }] });
    expect(started.ok).toBe(true);
    expect(getByText("Keep old keys readable").textContent).toContain("In progress");
    await leave();
    expect(getByRole("status").textContent).toBe("Keep old keys readable: In progress");

    const finished = await agent.act({ steps: [{ ref: "Plan", action: "setStatus", args: ["legacy", "done"] }] });
    expect(finished.ok).toBe(false);
    expect(finished.error?.message).toContain('kept step "legacy" in-progress');
    expect(getByText("Keep old keys readable").textContent).toContain("In progress");
    expect(asked).toEqual([
      ["legacy", "in-progress"],
      ["legacy", "done"],
    ]);

    const unknown = await agent.act({ steps: [{ ref: "Plan", action: "setStatus", args: ["deploy", "done"] }] });
    expect(unknown.error?.message).toContain('No step "deploy"');
  });

  test("an empty plan says so and offers no fold", () => {
    const { getByText, queryByRole } = render(<TaskPlan steps={[]} />);
    expect(getByText("No steps yet")).toBeTruthy();
    expect(queryByRole("button")).toBe(null);
  });
});
