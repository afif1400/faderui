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

  test("min and max hold when they have more decimals than the fine step", async () => {
    const agent = createAgent();
    const cases = [
      { label: "Percent", min: undefined, max: 99.99, defaultValue: 50, step: 1, start: "50" },
      { label: "Low", min: 0.24, max: 2, defaultValue: undefined, step: 1, start: "0.24" },
      { label: "Quarter", min: 0.25, max: 1.25, defaultValue: undefined, step: 1, start: "0.25" },
      { label: "Wide", min: 0, max: 255.75, defaultValue: undefined, step: 5, start: "0" },
      { label: "Third", min: 0, max: 33.33, defaultValue: 10, step: 1, start: "10" },
    ];
    const { getByRole } = render(
      <div>
        {cases.map(({ start, ...props }) => (
          <ScrubNumber key={props.label} {...props} />
        ))}
        <ScrubNumber label="Above" max={99.99} value={120} />
      </div>,
    );

    for (const { label, min, max, start } of cases) {
      const field = getByRole("spinbutton", { name: label });
      expect([label, field.getAttribute("aria-valuenow")]).toEqual([label, start]);

      fireEvent.keyDown(field, { key: "End" });
      expect([label, field.getAttribute("aria-valuenow")]).toEqual([label, String(max)]);
      // The number a person sees and hears is the bound, not a rounded one.
      expect(field.getAttribute("aria-valuetext")).toBe(String(max));
      fireEvent.keyDown(field, { key: "ArrowUp" });
      expect(field.getAttribute("aria-valuenow")).toBe(String(max));
      // A bound off the grid is not a dead end.
      fireEvent.keyDown(field, { key: "ArrowDown", altKey: true });
      expect(Number(field.getAttribute("aria-valuenow"))).toBeLessThan(max);

      const toMax = await act(() => agent.act({ steps: [{ ref: label, action: "setValue", args: [max] }] }));
      expect([label, toMax.ok]).toEqual([label, true]);
      expect(field.getAttribute("aria-valuenow")).toBe(String(max));

      if (min === undefined) continue;
      fireEvent.keyDown(field, { key: "Home" });
      expect(field.getAttribute("aria-valuenow")).toBe(String(min));
      expect(field.getAttribute("aria-valuetext")).toBe(String(min));
      const toMin = await act(() => agent.act({ steps: [{ ref: label, action: "setValue", args: [min] }] }));
      expect([label, toMin.ok]).toEqual([label, true]);
    }

    expect(getByRole("spinbutton", { name: "Above" }).getAttribute("aria-valuenow")).toBe("99.99");

    const between = await act(() => agent.act({ steps: [{ ref: "Third", action: "setValue", args: [33.32] }] }));
    expect(between.ok).toBe(false);
  });

  test("decimal steps show no floating-point noise and take an agent's exact value", async () => {
    const agent = createAgent();
    const cases = [
      { step: 0.7, shown: ["0.7", "1.4", "2.1"] },
      { step: 0.07, shown: ["0.07", "0.14", "0.21"] },
      { step: 1.1, shown: ["1.1", "2.2", "3.3"] },
      { step: 1.4, shown: ["1.4", "2.8", "4.2"] },
    ];
    const { getByRole } = render(
      <div>
        {cases.map(({ step }) => (
          <ScrubNumber key={step} label={`Step ${step}`} step={step} />
        ))}
      </div>,
    );

    for (const { step, shown } of cases) {
      const name = `Step ${step}`;
      const field = getByRole("spinbutton", { name });
      const seen = shown.map(() => {
        fireEvent.keyDown(field, { key: "ArrowUp" });
        expect(field.getAttribute("aria-valuetext")).toBe(field.getAttribute("aria-valuenow"));
        return field.getAttribute("aria-valuenow");
      });
      expect(seen).toEqual(shown);

      fireEvent.keyDown(field, { key: "ArrowUp", shiftKey: true });
      fireEvent.keyDown(field, { key: "ArrowDown", shiftKey: true });
      fireEvent.keyDown(field, { key: "ArrowUp", altKey: true });
      fireEvent.keyDown(field, { key: "ArrowDown", altKey: true });
      expect(field.getAttribute("aria-valuenow")).toBe(String(shown[2]));

      fireEvent.keyDown(field, { key: "ArrowDown" });
      const set = await act(() =>
        agent.act({ steps: [{ ref: name, action: "setValue", args: [Number(shown[2])] }] }),
      );
      expect([name, set.ok]).toEqual([name, true]);
      expect(field.getAttribute("aria-valuenow")).toBe(String(shown[2]));
    }
  });

  test("an infinite bound means no bound on that side", async () => {
    const agent = createAgent();
    const { getByRole } = render(
      <div>
        <ScrubNumber label="Open" min={-Infinity} max={Infinity} defaultValue={5} />
        <ScrubNumber label="Low only" min={0} max={Infinity} />
        <ScrubNumber label="High only" min={-Infinity} max={10} defaultValue={9} />
      </div>,
    );

    const open = getByRole("spinbutton", { name: "Open" });
    expect(open.getAttribute("aria-valuenow")).toBe("5");
    expect(open.hasAttribute("aria-valuemin")).toBe(false);
    expect(open.hasAttribute("aria-valuemax")).toBe(false);
    fireEvent.keyDown(open, { key: "End" });
    fireEvent.keyDown(open, { key: "Home" });
    expect(open.getAttribute("aria-valuenow")).toBe("5");
    fireEvent.keyDown(open, { key: "ArrowDown", shiftKey: true });
    expect(open.getAttribute("aria-valuenow")).toBe("-5");
    const set = await act(() => agent.act({ steps: [{ ref: "Open", action: "setValue", args: [-400] }] }));
    expect(set.ok).toBe(true);
    expect(open.getAttribute("aria-valuetext")).toBe("-400");

    // The bound on the other side still holds.
    const low = getByRole("spinbutton", { name: "Low only" });
    fireEvent.keyDown(low, { key: "ArrowDown" });
    expect(low.getAttribute("aria-valuenow")).toBe("0");
    const high = getByRole("spinbutton", { name: "High only" });
    fireEvent.keyDown(high, { key: "ArrowUp", shiftKey: true });
    expect(high.getAttribute("aria-valuenow")).toBe("10");
    expect(high.hasAttribute("aria-valuemin")).toBe(false);
  });

  test("new bounds move an uncontrolled value that falls outside them, and only then", () => {
    const changes: number[] = [];
    const field = (min: number | undefined, max: number | undefined) => (
      <ScrubNumber label="Size" min={min} max={max} defaultValue={50} onValueChange={(v) => changes.push(v)} />
    );
    const { getByRole, rerender } = render(field(0, 100));
    const size = getByRole("spinbutton", { name: "Size" });

    rerender(field(0, 33.33));
    expect(size.getAttribute("aria-valuenow")).toBe("33.33");
    // A wider range leaves the value alone, and it still shows in full.
    rerender(field(0, 100));
    expect(size.getAttribute("aria-valuenow")).toBe("33.33");
    expect(size.getAttribute("aria-valuetext")).toBe("33.33");
    rerender(field(40, undefined));
    expect(size.getAttribute("aria-valuenow")).toBe("40");
    // Like the first render and a controlled value, this clamp is silent.
    expect(changes).toEqual([]);

    fireEvent.keyDown(size, { key: "ArrowUp" });
    expect(size.getAttribute("aria-valuenow")).toBe("41");
    expect(changes).toEqual([41]);
  });

  test("every step moves when smallStep or largeStep is out of order with step", () => {
    const { getByRole } = render(
      <div>
        <ScrubNumber label="Big fine step" step={1} smallStep={2} />
        <ScrubNumber label="Tiny coarse step" step={1} largeStep={0.01} />
      </div>,
    );

    const fine = getByRole("spinbutton", { name: "Big fine step" });
    const at = (el: HTMLElement, init: KeyboardEventInit) => {
      fireEvent.keyDown(el, init);
      return el.getAttribute("aria-valuenow");
    };
    expect(at(fine, { key: "ArrowUp" })).toBe("1");
    expect(at(fine, { key: "ArrowDown" })).toBe("0");
    expect(at(fine, { key: "ArrowDown" })).toBe("-1");
    expect(at(fine, { key: "ArrowUp", altKey: true })).toBe("1");
    expect(at(fine, { key: "ArrowDown", altKey: true })).toBe("-1");

    const coarse = getByRole("spinbutton", { name: "Tiny coarse step" });
    expect(at(coarse, { key: "ArrowUp", shiftKey: true })).toBe("0.01");
    expect(at(coarse, { key: "ArrowDown", shiftKey: true })).toBe("0");
  });

  test("a pixelsPerStep of 0 falls back to the default instead of throwing on a drag", () => {
    const { getByRole } = render(
      <div>
        <ScrubNumber label="Default" />
        <ScrubNumber label="Zero" pixelsPerStep={0} />
      </div>,
    );
    const [normal, zero] = ["Default", "Zero"].map((name) => {
      const field = getByRole("spinbutton", { name });
      const pointer = { button: 0, pointerId: 1, clientY: 10 };
      fireEvent.pointerDown(field, { ...pointer, buttons: 1, clientX: 0 });
      fireEvent.pointerMove(field, { ...pointer, buttons: 1, clientX: 40 });
      // The release hands over the last move without waiting for a frame.
      fireEvent.pointerUp(field, { ...pointer, clientX: 40 });
      return Number(field.getAttribute("aria-valuenow"));
    });
    expect(normal).toBeGreaterThan(0);
    expect(zero).toBe(normal as number);
  });

  test("an app's own aria-describedby is kept beside the hint", () => {
    const { container, getByRole } = render(
      <div>
        <p id="gain-help">Applied before the limiter.</p>
        <ScrubNumber label="Gain" aria-describedby="gain-help" />
      </div>,
    );
    const ids = getByRole("spinbutton", { name: "Gain" }).getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(ids[0]).toBe("gain-help");
    expect(container.querySelector(`[id="${ids[1]}"]`)?.textContent).toContain("Drag sideways");
  });
});
