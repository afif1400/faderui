import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { XYPad } from "@/components/ui/xy-pad";

afterEach(cleanup);

describe("XYPad", () => {
  test("passes axe and moves both axes with the arrow keys", async () => {
    const points: { x: number; y: number }[] = [];
    const { container, getByRole } = render(
      <XYPad
        label="Filter"
        defaultValue={{ x: 40, y: 60 }}
        xAxis={{ label: "Cutoff" }}
        yAxis={{ label: "Resonance", format: (v) => `${v}%` }}
        onValueChange={(point) => points.push(point)}
      />,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Filter" })).toBeTruthy();

    const puck = getByRole("slider", { name: "Filter" });
    expect(puck.getAttribute("aria-roledescription")).toBe("2D slider");
    expect(puck.getAttribute("aria-valuetext")).toBe("Cutoff 40, Resonance 60%");
    expect(puck.getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(puck, { key: "ArrowRight" });
    fireEvent.keyDown(puck, { key: "ArrowUp" });
    fireEvent.keyDown(puck, { key: "ArrowUp", shiftKey: true });
    expect(puck.getAttribute("aria-valuetext")).toBe("Cutoff 41, Resonance 71%");
    fireEvent.keyDown(puck, { key: "End" });
    expect(puck.getAttribute("aria-valuetext")).toBe("Cutoff 100, Resonance 71%");
    expect(points.at(-1)).toEqual({ x: 100, y: 71 });
  });

  test("snaps to the grid and springs back to rest when the pointer lets go, not after a key", () => {
    const { getByRole } = render(
      <XYPad
        aria-label="Field"
        grid={4}
        snapToGrid
        springBack
        xAxis={{ min: -50, max: 50 }}
        rest={{ x: 0, y: 50 }}
      />,
    );
    const puck = getByRole("slider", { name: "Field" });
    expect(puck.getAttribute("aria-valuetext")).toBe("X 0, Y 50");
    // A key moves one grid cell and stays.
    fireEvent.keyDown(puck, { key: "ArrowRight" });
    expect(puck.getAttribute("aria-valuetext")).toBe("X 25, Y 50");
    fireEvent.keyDown(puck, { key: "ArrowDown" });
    expect(puck.getAttribute("aria-valuetext")).toBe("X 25, Y 25");
  });

  test("an agent reads its own entry and sets x and y", async () => {
    const agent = createAgent();
    const { getByRole } = render(
      <XYPad label="Filter" defaultValue={{ x: 10, y: 20 }} xAxis={{ label: "Cutoff" }} yAxis={{ label: "Resonance" }} />,
    );
    const puck = getByRole("slider", { name: "Filter" });
    const entry = agent.snapshot().find((item) => item.component === "xy-pad");
    console.log("xy-pad snapshot entry:", JSON.stringify(entry));
    expect(entry).toMatchObject({
      component: "xy-pad",
      label: "Filter",
      value: { x: 10, y: 20 },
      disabled: false,
      actions: ["setValue", "setX", "setY", "center"],
    });

    const both = await act(() => agent.act({ steps: [{ ref: "Filter", action: "setValue", args: [75, 30] }] }));
    expect(both.ok).toBe(true);
    expect(puck.getAttribute("aria-valuetext")).toBe("Cutoff 75, Resonance 30");
    const x = await act(() => agent.act({ steps: [{ ref: "Filter", action: "setX", args: [5] }] }));
    expect(x.ok).toBe(true);
    const y = await act(() => agent.act({ steps: [{ ref: "Filter", action: "setY", args: [95] }] }));
    expect(y.ok).toBe(true);
    expect(puck.getAttribute("aria-valuetext")).toBe("Cutoff 5, Resonance 95");
    const home = await act(() => agent.act({ steps: [{ ref: "Filter", action: "center" }] }));
    expect(home.ok).toBe(true);
    expect(puck.getAttribute("aria-valuetext")).toBe("Cutoff 50, Resonance 50");
  });

  test("an agent is refused outside an axis, off the grid, when disabled, and when the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [value, setValue] = useState({ x: 20, y: 20 });
      return (
        <XYPad
          label="Held"
          value={value}
          onValueChange={(next, details) => {
            if (details.source === "agent") details.cancel();
            else setValue(next);
          }}
        />
      );
    }
    const { getByRole } = render(
      <div>
        <XYPad label="Snap" grid={4} snapToGrid />
        <XYPad label="Locked" disabled />
        <Held />
      </div>,
    );
    for (const [action, args] of [
      ["setValue", [120, 50]],
      ["setX", [-1]],
      ["setY", [30]],
      ["setValue", ["left", 2]],
    ] as const) {
      const result = await act(() => agent.act({ steps: [{ ref: "Snap", action, args: [...args] }] }));
      expect([action, result.ok]).toEqual([action, false]);
    }
    expect(getByRole("slider", { name: "Snap" }).getAttribute("aria-valuetext")).toBe("X 50, Y 50");

    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "setX", args: [10] }] }));
    expect(locked.ok).toBe(false);
    const lockedPuck = getByRole("slider", { name: "Locked" });
    expect(lockedPuck.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(lockedPuck, { key: "ArrowRight" });
    expect(lockedPuck.getAttribute("aria-valuetext")).toBe("X 50, Y 50");

    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "setValue", args: [80, 80] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("kept the pad at 20, 20");
    const held = getByRole("slider", { name: "Held" });
    expect(held.getAttribute("aria-valuetext")).toBe("X 20, Y 20");
    fireEvent.keyDown(held, { key: "ArrowUp" });
    expect(held.getAttribute("aria-valuetext")).toBe("X 20, Y 21");
  });

  test("an axis with min equal to max keeps its one value", () => {
    const { getByRole } = render(<XYPad aria-label="Line" xAxis={{ min: 5, max: 5 }} />);
    const puck = getByRole("slider", { name: "Line" });
    expect(puck.getAttribute("aria-valuetext")).toBe("X 5, Y 50");
    fireEvent.keyDown(puck, { key: "ArrowRight" });
    expect(puck.getAttribute("aria-valuetext")).toBe("X 5, Y 50");
  });
});
