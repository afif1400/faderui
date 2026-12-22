import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { Knob } from "@/components/ui/knob";

afterEach(cleanup);

describe("Knob", () => {
  test("passes axe and turns with the slider keys", async () => {
    const changes: number[] = [];
    const commits: number[] = [];
    const { container, getByRole } = render(
      <Knob
        label="Gain"
        min={-24}
        max={24}
        defaultValue={0}
        unit="dB"
        onValueChange={(v) => changes.push(v)}
        onValueCommit={(v) => commits.push(v)}
      />,
    );
    expect((await axe(container)).violations).toEqual([]);

    const dial = getByRole("slider", { name: "Gain" });
    expect(dial.getAttribute("aria-valuenow")).toBe("0");
    expect(dial.getAttribute("aria-valuemin")).toBe("-24");
    expect(dial.getAttribute("aria-valuemax")).toBe("24");
    expect(dial.getAttribute("aria-valuetext")).toBe("0 dB");
    expect(dial.getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(dial, { key: "ArrowUp" });
    expect(dial.getAttribute("aria-valuenow")).toBe("1");
    fireEvent.keyDown(dial, { key: "ArrowLeft" });
    expect(dial.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(dial, { key: "PageUp" });
    expect(dial.getAttribute("aria-valuenow")).toBe("10");
    fireEvent.keyDown(dial, { key: "End" });
    expect(dial.getAttribute("aria-valuenow")).toBe("24");
    fireEvent.keyDown(dial, { key: "ArrowUp" });
    expect(dial.getAttribute("aria-valuenow")).toBe("24");
    fireEvent.keyDown(dial, { key: "Home" });
    expect(dial.getAttribute("aria-valuenow")).toBe("-24");
    fireEvent.keyDown(dial, { key: "PageDown" });
    expect(dial.getAttribute("aria-valuenow")).toBe("-24");
    expect(changes).toEqual([1, 0, 10, 24, -24]);
    expect(commits).toEqual([1, 0, 10, 24, -24]);
  });

  test("a key stops at a detent before it passes it", () => {
    const { getByRole } = render(<Knob aria-label="Pan" min={-50} max={50} defaultValue={-5} detents={[0]} />);
    const dial = getByRole("slider", { name: "Pan" });
    fireEvent.keyDown(dial, { key: "PageUp" });
    expect(dial.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(dial, { key: "PageUp" });
    expect(dial.getAttribute("aria-valuenow")).toBe("10");
  });

  test("the wheel turns the knob only while it has focus", () => {
    const { getByRole } = render(<Knob label="Mix" defaultValue={50} />);
    const dial = getByRole("slider", { name: "Mix" });

    fireEvent.wheel(dial, { deltaY: -120 });
    expect(dial.getAttribute("aria-valuenow")).toBe("50");

    dial.focus();
    fireEvent.wheel(dial, { deltaY: -120 });
    expect(dial.getAttribute("aria-valuenow")).toBe("53");
    fireEvent.wheel(dial, { deltaY: 40 });
    expect(dial.getAttribute("aria-valuenow")).toBe("52");
  });

  test("a double press resets, and a typed value lands inside the range", () => {
    const { getByRole } = render(<Knob label="Drive" defaultValue={20} resetValue={0} unit="%" />);
    const dial = getByRole("slider", { name: "Drive" });
    const field = getByRole("textbox", { name: "Drive value" });
    expect((field as HTMLInputElement).value).toBe("20 %");

    fireEvent.keyDown(dial, { key: "ArrowUp" });
    for (const id of [1, 2]) {
      fireEvent.pointerDown(dial, { button: 0, pointerId: id, clientX: 10, clientY: 10 });
      fireEvent.pointerUp(dial, { button: 0, pointerId: id, clientX: 10, clientY: 10 });
    }
    expect(dial.getAttribute("aria-valuenow")).toBe("0");

    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "37" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(dial.getAttribute("aria-valuenow")).toBe("37");

    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "250" } });
    fireEvent.blur(field);
    expect(dial.getAttribute("aria-valuenow")).toBe("100");

    // Text that is not a number changes nothing.
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "loud" } });
    fireEvent.blur(field);
    expect(dial.getAttribute("aria-valuenow")).toBe("100");
    expect((field as HTMLInputElement).value).toBe("100 %");
  });

  test("an agent reads its own entry and turns the knob", async () => {
    const agent = createAgent();
    const { getByRole } = render(<Knob label="Cutoff" min={0} max={10} step={0.5} defaultValue={4} />);
    const dial = getByRole("slider", { name: "Cutoff" });

    const entry = agent.snapshot().find((item) => item.component === "knob");
    expect(entry).toMatchObject({
      component: "knob",
      label: "Cutoff",
      value: 4,
      min: 0,
      max: 10,
      disabled: false,
      actions: ["setValue", "increment", "decrement", "reset"],
    });

    const set = await act(() => agent.act({ steps: [{ ref: "Cutoff", action: "setValue", args: [7.5] }] }));
    expect(set.ok).toBe(true);
    expect(dial.getAttribute("aria-valuenow")).toBe("7.5");

    const up = await act(() => agent.act({ steps: [{ ref: "Cutoff", action: "increment" }] }));
    expect(up.ok).toBe(true);
    expect(dial.getAttribute("aria-valuenow")).toBe("8");

    const reset = await act(() => agent.act({ steps: [{ ref: "Cutoff", action: "reset" }] }));
    expect(reset.ok).toBe(true);
    expect(dial.getAttribute("aria-valuenow")).toBe("4");
  });

  test("an agent is refused outside the range, between steps, when disabled, and when the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [value, setValue] = useState(10);
      return (
        <Knob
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
        <Knob label="Tone" min={0} max={10} step={0.5} defaultValue={4} />
        <Knob label="Locked" defaultValue={30} disabled />
        <Held />
      </div>,
    );

    const tone = getByRole("slider", { name: "Tone" });
    for (const args of [[11], [3.2], ["loud"]]) {
      const result = await act(() => agent.act({ steps: [{ ref: "Tone", action: "setValue", args }] }));
      expect(result.ok).toBe(false);
    }
    expect(tone.getAttribute("aria-valuenow")).toBe("4");

    const locked = getByRole("slider", { name: "Locked" });
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(locked, { key: "ArrowUp" });
    expect(locked.getAttribute("aria-valuenow")).toBe("30");
    const refused = await act(() => agent.act({ steps: [{ ref: "Locked", action: "increment" }] }));
    expect(refused.ok).toBe(false);
    // A disabled knob offers an agent no actions at all, and its entry says so.
    expect(refused.error?.message).toContain("takes no increment");
    expect(agent.snapshot().find((item) => item.label === "Locked")).toMatchObject({ disabled: true, actions: [] });
    expect(locked.getAttribute("aria-valuenow")).toBe("30");

    const held = getByRole("slider", { name: "Held" });
    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "setValue", args: [60] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("kept the knob at 10");
    expect(held.getAttribute("aria-valuenow")).toBe("10");
    // A person's change still goes through the same app.
    fireEvent.keyDown(held, { key: "ArrowUp" });
    expect(held.getAttribute("aria-valuenow")).toBe("11");
  });

  test("min equal to max leaves one value", () => {
    const { getByRole } = render(<Knob label="Fixed" min={5} max={5} />);
    const dial = getByRole("slider", { name: "Fixed" });
    expect(dial.getAttribute("aria-valuenow")).toBe("5");
    fireEvent.keyDown(dial, { key: "ArrowUp" });
    expect(dial.getAttribute("aria-valuenow")).toBe("5");
  });

  test("a formatted value is edited as a plain number, and leaving the field untouched keeps it", () => {
    const changes: number[] = [];
    const pan = (value: number) => (value < 0 ? `L ${-value}` : `R ${value}`);
    const { getByRole } = render(
      <Knob label="Pan" min={-50} max={50} defaultValue={-18} formatValue={pan} onValueChange={(v) => changes.push(v)} />,
    );
    const field = getByRole("textbox", { name: "Pan value" }) as HTMLInputElement;
    expect(field.value).toBe("L 18");

    fireEvent.focus(field);
    expect(field.value).toBe("-18");
    fireEvent.blur(field);
    expect(field.value).toBe("L 18");
    expect(changes).toEqual([]);

    // Enter keeps the field open on the plain number, ready for another edit.
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "-30" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field.value).toBe("-30");
    fireEvent.blur(field);
    expect(field.value).toBe("L 30");
    expect(changes).toEqual([-30]);
  });
});
