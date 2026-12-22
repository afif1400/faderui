import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { JogWheel } from "@/components/ui/jog-wheel";

afterEach(cleanup);

describe("JogWheel", () => {
  test("passes axe, is a spinbutton with no ends, and steps with the keys", async () => {
    const steps: number[] = [];
    const { container, getByRole } = render(<JogWheel label="Frame" defaultValue={10} largeStep={24} onStep={(n) => steps.push(n)} />);
    expect((await axe(container)).violations).toEqual([]);

    const wheel = getByRole("spinbutton", { name: "Frame" });
    expect(wheel.getAttribute("aria-valuenow")).toBe("10");
    expect(wheel.hasAttribute("aria-valuemin")).toBe(false);
    expect(wheel.hasAttribute("aria-valuemax")).toBe(false);
    expect(wheel.getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(wheel, { key: "ArrowUp" });
    fireEvent.keyDown(wheel, { key: "ArrowRight" });
    expect(wheel.getAttribute("aria-valuenow")).toBe("12");
    fireEvent.keyDown(wheel, { key: "ArrowLeft" });
    expect(wheel.getAttribute("aria-valuenow")).toBe("11");
    fireEvent.keyDown(wheel, { key: "PageDown" });
    expect(wheel.getAttribute("aria-valuenow")).toBe("-13");
    // No ends, so Home and End go nowhere.
    fireEvent.keyDown(wheel, { key: "Home" });
    fireEvent.keyDown(wheel, { key: "End" });
    expect(wheel.getAttribute("aria-valuenow")).toBe("-13");
    expect(steps).toEqual([1, 1, -1, -24]);
  });

  test("the mouse wheel turns it only while it has focus", () => {
    const { getByRole } = render(<JogWheel aria-label="Line" />);
    const wheel = getByRole("spinbutton", { name: "Line" });
    fireEvent.wheel(wheel, { deltaY: -120 });
    expect(wheel.getAttribute("aria-valuenow")).toBe("0");
    wheel.focus();
    fireEvent.wheel(wheel, { deltaY: -120 });
    expect(wheel.getAttribute("aria-valuenow")).toBe("3");
  });

  test("the shuttle ring is a slider that stops on Escape and when focus leaves", async () => {
    const levels: number[] = [];
    const { container, getByRole } = render(
      <JogWheel label="Clip" shuttle shuttleSpeeds={[1, 2, 4]} onShuttleChange={(level) => levels.push(level)} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    const ring = getByRole("slider", { name: "Shuttle" });
    expect(ring.getAttribute("aria-valuemin")).toBe("-3");
    expect(ring.getAttribute("aria-valuemax")).toBe("3");
    expect(ring.getAttribute("aria-valuetext")).toBe("Stopped");

    fireEvent.keyDown(ring, { key: "ArrowRight" });
    fireEvent.keyDown(ring, { key: "ArrowRight" });
    expect(ring.getAttribute("aria-valuetext")).toBe("Forward 2×");
    fireEvent.keyDown(ring, { key: "Escape" });
    expect(ring.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(ring, { key: "Home" });
    expect(ring.getAttribute("aria-valuetext")).toBe("Reverse 4×");
    fireEvent.blur(ring);
    expect(ring.getAttribute("aria-valuenow")).toBe("0");
    expect(levels).toEqual([1, 2, 0, -3, 0]);
  });

  test("without shuttle there is no ring", () => {
    const { queryByRole } = render(<JogWheel label="Plain" />);
    expect(queryByRole("slider")).toBeNull();
  });

  test("an agent reads its own entry and steps by an amount", async () => {
    const agent = createAgent();
    const { getByRole } = render(<JogWheel label="Scrub" defaultValue={100} shuttle />);
    const wheel = getByRole("spinbutton", { name: "Scrub" });

    const entry = agent.snapshot().find((item) => item.component === "jog-wheel");
    expect(entry).toMatchObject({
      component: "jog-wheel",
      label: "Scrub",
      value: 100,
      shuttle: 0,
      speed: 0,
      disabled: false,
      actions: ["step"],
    });

    const forward = await act(() => agent.act({ steps: [{ ref: "Scrub", action: "step", args: [12] }] }));
    expect(forward.ok).toBe(true);
    expect(wheel.getAttribute("aria-valuenow")).toBe("112");
    const back = await act(() => agent.act({ steps: [{ ref: "Scrub", action: "step", args: [-200] }] }));
    expect(back.ok).toBe(true);
    expect(wheel.getAttribute("aria-valuenow")).toBe("-88");
  });

  test("an agent is refused a zero or partial step, when disabled, and when the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [value, setValue] = useState(0);
      return (
        <JogWheel
          label="Held"
          value={value}
          onValueChange={(next, details) => {
            // The clip starts at 0: a step below it is refused.
            if (next < 0) details.cancel();
            else setValue(next);
          }}
        />
      );
    }
    const { getByRole } = render(
      <div>
        <JogWheel label="Open" />
        <JogWheel label="Locked" defaultValue={5} disabled />
        <Held />
      </div>,
    );

    for (const args of [[0], [1.5], ["two"], [Number.POSITIVE_INFINITY]]) {
      const result = await act(() => agent.act({ steps: [{ ref: "Open", action: "step", args }] }));
      expect(result.ok).toBe(false);
    }
    expect(getByRole("spinbutton", { name: "Open" }).getAttribute("aria-valuenow")).toBe("0");

    const locked = getByRole("spinbutton", { name: "Locked" });
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(locked, { key: "ArrowUp" });
    expect(locked.getAttribute("aria-valuenow")).toBe("5");
    const refused = await act(() => agent.act({ steps: [{ ref: "Locked", action: "step", args: [1] }] }));
    expect(refused.ok).toBe(false);
    expect(locked.getAttribute("aria-valuenow")).toBe("5");

    const held = getByRole("spinbutton", { name: "Held" });
    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "step", args: [-1] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("kept the wheel at 0");
    expect(held.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(held, { key: "ArrowDown" });
    expect(held.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(held, { key: "ArrowUp" });
    expect(held.getAttribute("aria-valuenow")).toBe("1");
  });
});
