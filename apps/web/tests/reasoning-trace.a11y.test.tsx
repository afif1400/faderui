import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ReasoningTrace, type ReasoningStep } from "@/components/ui/reasoning-trace";

afterEach(cleanup);

const STEPS: ReasoningStep[] = [
  { id: "s1", title: "Checked tokens", detail: "Verified monochrome surfaces.", status: "done", durationMs: 310 },
  { id: "s2", title: "Validated ARIA", detail: "Zero violations.", status: "running" },
];

describe("ReasoningTrace", () => {
  test("passes axe closed and open, renders steps, and toggles via UI SDK agent", async () => {
    const agent = createAgent();
    const { container } = render(
      <ReasoningTrace status="thinking" durationMs={1400} steps={STEPS} />,
    );

    expect((await axe(container)).violations).toEqual([]);

    const trigger = within(container).getByRole("button");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    const entry = agent.snapshot().find((item) => item.component === "collapsible");
    if (!entry) throw new Error("Expected collapsible entry in agent snapshot");

    const openRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open", args: [] }] }),
    );
    expect(openRes.ok).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(within(container).getByText("Checked tokens")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    const closeRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "close", args: [] }] }),
    );
    expect(closeRes.ok).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  test("takes className as a function of its state", () => {
    const { container } = render(
      <ReasoningTrace defaultOpen className={(state) => (state.open ? "fn-open" : "fn-closed")} />,
    );
    expect(container.querySelector(".fn-open")).toBeTruthy();
  });

  test("labels.stepLabel and labels.stepsLabel name the list of steps with its count", () => {
    const labels = { stepLabel: "Schritt", stepsLabel: "Schritte" };
    const { getByRole, rerender } = render(
      <ReasoningTrace defaultOpen steps={STEPS} labels={labels} />,
    );
    expect(getByRole("list", { name: "2 Schritte" })).toBeTruthy();

    rerender(<ReasoningTrace defaultOpen steps={STEPS.slice(0, 1)} labels={labels} />);
    expect(getByRole("list", { name: "1 Schritt" })).toBeTruthy();
  });

  test("puts its own data-slot on the root, also with a custom element", () => {
    const { container, rerender } = render(<ReasoningTrace steps={STEPS} className="mine" />);
    const root = () => container.querySelector('[data-slot="reasoning-trace"]');
    expect(root()?.tagName).toBe("DIV");
    expect(root()?.className).toContain("mine");
    rerender(<ReasoningTrace steps={STEPS} className="mine" render={<section />} />);
    expect(root()?.tagName).toBe("SECTION");
    expect(root()?.className).toContain("mine");
    rerender(<ReasoningTrace steps={STEPS} render={(part) => <article {...part} />} />);
    expect(root()?.tagName).toBe("ARTICLE");
  });
});
