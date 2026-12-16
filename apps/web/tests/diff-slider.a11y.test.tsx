import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { DiffSlider } from "@/components/micro/diff-slider";

afterEach(cleanup);

const Before = () => <div>Original</div>;
const After = () => <div>Edited</div>;

describe("DiffSlider", () => {
  test("passes axe, steps by keyboard, and stops at the centre detent", async () => {
    const changes: number[] = [];
    const { container, getByRole } = render(
      <DiffSlider before={<Before />} after={<After />} defaultValue={46} step={3} onValueChange={(v) => changes.push(v)} />,
    );

    expect((await axe(container)).violations).toEqual([]);
    const handle = getByRole("slider", { name: "Comparison position" });
    expect(handle.getAttribute("aria-valuenow")).toBe("46");
    expect(handle.getAttribute("aria-valuemin")).toBe("0");
    expect(handle.getAttribute("aria-valuemax")).toBe("100");
    expect(handle.getAttribute("aria-valuetext")).toBe("Before 46%, After 54%");

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("49");
    // 49 + 3 would cross the centre, so the step stops on it.
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("50");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("53");
    fireEvent.keyDown(handle, { key: "PageUp" });
    expect(handle.getAttribute("aria-valuenow")).toBe("63");
    fireEvent.keyDown(handle, { key: "End" });
    expect(handle.getAttribute("aria-valuenow")).toBe("100");
    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle.getAttribute("aria-valuenow")).toBe("0");
    expect(handle.getAttribute("aria-valuetext")).toBe("Before 0%, After 100%");
    expect(changes).toEqual([49, 50, 53, 63, 100, 0]);
  });

  test("agent setValue and reset share the rules and refuse when disabled", async () => {
    const agent = createAgent();
    const { container, getAllByRole, getByRole } = render(
      <div>
        <DiffSlider before={<Before />} after={<After />} aria-label="Photo compare" />
        <DiffSlider before={<Before />} after={<After />} disabled labels={{ handle: "Locked compare" }} />
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Photo compare" })).toBeDefined();
    const [handle, locked] = getAllByRole("slider");
    if (!handle || !locked) throw new Error("Expected two sliders");
    const entries = agent.snapshot().filter((entry) => entry.component === "diff-slider");
    const [live, frozen] = entries;
    if (!live || !frozen) throw new Error("Expected diff-slider entries in the agent snapshot");

    const set = await act(() => agent.act({ steps: [{ ref: live.ref, action: "setValue", args: [30] }] }));
    expect(set.ok).toBe(true);
    expect(handle.getAttribute("aria-valuenow")).toBe("30");

    const outside = await act(() => agent.act({ steps: [{ ref: live.ref, action: "setValue", args: [140] }] }));
    expect(outside.ok).toBe(false);
    expect(handle.getAttribute("aria-valuenow")).toBe("30");

    const reset = await act(() => agent.act({ steps: [{ ref: live.ref, action: "reset" }] }));
    expect(reset.ok).toBe(true);
    expect(handle.getAttribute("aria-valuenow")).toBe("50");

    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(locked, { key: "ArrowLeft" });
    expect(locked.getAttribute("aria-valuenow")).toBe("50");
    const refused = await act(() => agent.act({ steps: [{ ref: frozen.ref, action: "setValue", args: [10] }] }));
    expect(refused.ok).toBe(false);
    expect(locked.getAttribute("aria-valuenow")).toBe("50");
  });

  test("a press hides the focus ring flag until a key, and a tag hides when its side is covered", () => {
    const { container, getByRole, getByText } = render(
      <DiffSlider before={<Before />} after={<After />} defaultValue={50} />,
    );
    const root = container.querySelector('[data-slot="diff-slider"]') as HTMLElement;
    const handle = getByRole("slider", { name: "Comparison position" });
    const beforeTag = getByText("Before");
    const afterTag = getByText("After");
    expect(beforeTag.className).not.toContain("opacity-0");
    expect(afterTag.className).not.toContain("opacity-0");

    fireEvent.pointerDown(root, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    expect(document.activeElement).toBe(handle);
    expect(handle.hasAttribute("data-pressed")).toBe(true);
    fireEvent.pointerUp(root, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });

    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle.hasAttribute("data-pressed")).toBe(false);
    expect(handle.getAttribute("aria-valuenow")).toBe("0");
    expect(beforeTag.className).toContain("opacity-0");
    expect(afterTag.className).not.toContain("opacity-0");

    fireEvent.keyDown(handle, { key: "End" });
    expect(beforeTag.className).not.toContain("opacity-0");
    expect(afterTag.className).toContain("opacity-0");
  });

  test("the line, the reveal and the knob read one position, so a glide keeps the knob on the line", () => {
    const { container, getByRole } = render(<DiffSlider before={<Before />} after={<After />} defaultValue={30} />);
    const handle = getByRole("slider", { name: "Comparison position" });
    const stage = container.querySelector('[data-slot="diff-slider"]')?.firstElementChild as HTMLElement;
    expect(stage.style.getPropertyValue("--diff-position")).toBe("30");

    // The knob's shift is a clamp of the same number, on transform, never on `left`.
    const knobShift = handle.parentElement as HTMLElement;
    expect(knobShift.style.transform).toContain("clamp(21px, calc(var(--diff-position) * 1%)");
    expect(knobShift.style.left).toBe("");
    expect(knobShift.style.transition).toBe("");
    expect((knobShift.parentElement as HTMLElement).style.transform).toBe("translateX(calc(var(--diff-position) * 1%))");

    fireEvent.keyDown(handle, { key: "End" });
    expect(stage.style.getPropertyValue("--diff-position")).toBe("100");
  });

  test("a step finer than two decimals still moves the handle", () => {
    const { getByRole } = render(
      <DiffSlider before={<Before />} after={<After />} defaultValue={10} step={0.001} />,
    );
    const handle = getByRole("slider", { name: "Comparison position" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("10.001");
    fireEvent.keyDown(handle, { key: "ArrowRight", altKey: true });
    expect(handle.getAttribute("aria-valuenow")).toBe("10.0011");
  });
});
