import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ScrubNumber } from "@/components/micro/scrub-number";

afterEach(cleanup);

describe("ScrubNumber", () => {
  test("passes axe, steps by keyboard with Shift and Alt, and keeps the bounds", async () => {
    const changes: number[] = [];
    const { container, getByRole } = render(
      <div>
        <ScrubNumber label="Opacity" min={0} max={100} defaultValue={50} unit="%" onValueChange={(v) => changes.push(v)} />
        <ScrubNumber label="Rotation" defaultValue={0} step={1} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const opacity = getByRole("spinbutton", { name: "Opacity" });
    expect(opacity.getAttribute("aria-valuenow")).toBe("50");
    expect(opacity.getAttribute("aria-valuemin")).toBe("0");
    expect(opacity.getAttribute("aria-valuemax")).toBe("100");
    expect(opacity.getAttribute("aria-valuetext")).toBe("50 %");
    expect(opacity.getAttribute("aria-describedby")).toBeTruthy();

    fireEvent.keyDown(opacity, { key: "ArrowUp" });
    expect(opacity.getAttribute("aria-valuenow")).toBe("51");
    fireEvent.keyDown(opacity, { key: "ArrowUp", shiftKey: true });
    expect(opacity.getAttribute("aria-valuenow")).toBe("61");
    fireEvent.keyDown(opacity, { key: "ArrowDown", altKey: true });
    expect(opacity.getAttribute("aria-valuenow")).toBe("60.9");
    fireEvent.keyDown(opacity, { key: "End" });
    expect(opacity.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(opacity, { key: "ArrowUp" });
    expect(opacity.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(opacity, { key: "Home" });
    expect(opacity.getAttribute("aria-valuenow")).toBe("0");
    expect(changes).toEqual([51, 61, 60.9, 100, 0]);

    // Without bounds, Home and End do nothing and the value is unbounded.
    const rotation = getByRole("spinbutton", { name: "Rotation" });
    expect(rotation.hasAttribute("aria-valuemin")).toBe(false);
    fireEvent.keyDown(rotation, { key: "Home" });
    expect(rotation.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(rotation, { key: "ArrowDown" });
    expect(rotation.getAttribute("aria-valuenow")).toBe("-1");
  });

  test("agent actions follow the same clamping and refuse when disabled", async () => {
    const agent = createAgent();
    const { getByRole } = render(
      <div>
        <ScrubNumber label="Gain" min={-12} max={12} defaultValue={0} />
        <ScrubNumber label="Locked" defaultValue={4} disabled />
      </div>,
    );

    const gain = getByRole("spinbutton", { name: "Gain" });
    const outside = await act(() => agent.act({ steps: [{ ref: "Gain", action: "setValue", args: [40] }] }));
    expect(outside.ok).toBe(false);
    expect(gain.getAttribute("aria-valuenow")).toBe("0");

    const set = await act(() => agent.act({ steps: [{ ref: "Gain", action: "setValue", args: [12] }] }));
    expect(set.ok).toBe(true);
    expect(gain.getAttribute("aria-valuenow")).toBe("12");

    const down = await act(() => agent.act({ steps: [{ ref: "Gain", action: "decrement" }] }));
    expect(down.ok).toBe(true);
    expect(gain.getAttribute("aria-valuenow")).toBe("11");

    const bad = await act(() => agent.act({ steps: [{ ref: "Gain", action: "setValue", args: ["loud"] }] }));
    expect(bad.ok).toBe(false);

    const locked = getByRole("spinbutton", { name: "Locked" });
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(locked, { key: "ArrowUp" });
    expect(locked.getAttribute("aria-valuenow")).toBe("4");
    const refused = await act(() => agent.act({ steps: [{ ref: "Locked", action: "increment" }] }));
    expect(refused.ok).toBe(false);
    expect(locked.getAttribute("aria-valuenow")).toBe("4");
  });

  test("a press takes focus without the focus ring flag; a key or a blur brings it back", () => {
    const { getByRole } = render(<ScrubNumber label="Opacity" min={0} max={100} defaultValue={50} />);
    const field = getByRole("spinbutton", { name: "Opacity" });
    expect(field.hasAttribute("data-pressed")).toBe(false);

    fireEvent.pointerDown(field, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    expect(document.activeElement).toBe(field);
    expect(field.hasAttribute("data-pressed")).toBe(true);
    fireEvent.pointerUp(field, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    expect(field.hasAttribute("data-pressed")).toBe(true);

    fireEvent.keyDown(field, { key: "ArrowUp" });
    expect(field.hasAttribute("data-pressed")).toBe(false);

    fireEvent.pointerDown(field, { button: 0, pointerId: 2, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(field, { button: 0, pointerId: 2, clientX: 10, clientY: 10 });
    expect(field.hasAttribute("data-pressed")).toBe(true);
    fireEvent.focusOut(field);
    expect(field.hasAttribute("data-pressed")).toBe(false);
  });
});
