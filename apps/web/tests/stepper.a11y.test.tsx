import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Stepper, type StepperStep } from "@/components/ui/stepper";

afterEach(cleanup);

const STEPS: StepperStep[] = [
  { id: "source", title: "Source", description: "Connect repository" },
  { id: "config", title: "Configure", description: "Build settings" },
  { id: "deploy", title: "Deploy", description: "Launch to edge" },
];

describe("Stepper", () => {
  test("passes axe in horizontal and vertical layouts, supports keyboard nav, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container } = render(
      <div>
        <Stepper aria-label="Deploy steps" steps={STEPS} defaultActiveStep={0} />
        <Stepper
          aria-label="Vertical steps"
          orientation="vertical"
          steps={STEPS}
          defaultActiveStep={1}
          linear
        />
        <Stepper aria-label="Locked steps" disabled steps={STEPS} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const navs = container.querySelectorAll('[data-slot="stepper"]');
    const horizontal = navs[0] as HTMLElement;
    const scoped = within(horizontal);

    // ArrowRight moves focus between steps
    const stepButtons = scoped.getAllByRole("button");
    expect(stepButtons[0]?.getAttribute("aria-current")).toBe("step");
    stepButtons[0]?.focus();
    fireEvent.keyDown(stepButtons[0] as HTMLButtonElement, { key: "ArrowRight" });
    expect(document.activeElement).toBe(stepButtons[1]);

    // Agent actions
    const snap = agent.snapshot();
    const entries = snap.filter(
      (entry) => entry.component === "stepper" && !("offPage" in entry && entry.offPage),
    );
    expect(entries.length).toBe(3);

    const active = entries[0];
    const locked = entries[2];
    if (!active || !locked) throw new Error("Expected stepper entries");
    expect(active.actions).toContain("goTo");
    expect(active.actions).toContain("next");
    expect(active.actions).toContain("complete");

    const nextRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "next", args: [] }] }),
    );
    expect(nextRes.ok).toBe(true);
    expect(scoped.getAllByRole("button")[1]?.getAttribute("aria-current")).toBe("step");

    const goToRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "goTo", args: ["deploy"] }] }),
    );
    expect(goToRes.ok).toBe(true);
    expect(scoped.getAllByRole("button")[2]?.getAttribute("aria-current")).toBe("step");

    const completeRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "complete", args: ["deploy"] }] }),
    );
    expect(completeRes.ok).toBe(true);
    expect(horizontal.querySelectorAll('[data-status="completed"]').length).toBeGreaterThanOrEqual(
      2,
    );

    const refusedLocked = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "next", args: [] }] }),
    );
    expect(refusedLocked.ok).toBe(false);
  });

  test("linear mode reaches only the next step by click or agent, and marks earlier steps completed", async () => {
    const agent = createAgent();
    const { container } = render(<Stepper aria-label="Linear steps" steps={STEPS} linear />);
    const nav = container.querySelector('[data-slot="stepper"]') as HTMLElement;
    const buttons = within(nav).getAllByRole("button") as HTMLButtonElement[];
    const items = nav.querySelectorAll('[data-slot="stepper-item"]');

    // The next step is reachable, the one after it is not.
    expect(buttons.map((button) => button.disabled)).toEqual([false, false, true]);

    const entry = agent.snapshot().find((candidate) => candidate.component === "stepper");
    if (!entry) throw new Error("Expected a stepper entry");
    const jump = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "goTo", args: ["deploy"] }] }),
    );
    expect(jump.ok).toBe(false);

    // Clicking the next step completes the one before it and unlocks the third.
    fireEvent.click(buttons[1] as HTMLButtonElement);
    expect(buttons[1]?.getAttribute("aria-current")).toBe("step");
    expect(items[0]?.getAttribute("data-status")).toBe("completed");
    expect(buttons[2]?.disabled).toBe(false);

    // The agent follows the same rule and back-fills the same way.
    const forward = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "goTo", args: ["deploy"] }] }),
    );
    expect(forward.ok).toBe(true);
    expect(buttons[2]?.getAttribute("aria-current")).toBe("step");
    expect(items[1]?.getAttribute("data-status")).toBe("completed");
  });

  test("reports every picked step, including the step that is already active", () => {
    const picked: number[] = [];
    const { getAllByRole } = render(
      <Stepper steps={STEPS} onStepChange={(index) => picked.push(index)} />,
    );
    const [first, second] = getAllByRole("button");
    fireEvent.click(first as HTMLElement);
    fireEvent.click(second as HTMLElement);
    expect(picked).toEqual([0, 1]);
  });
});
