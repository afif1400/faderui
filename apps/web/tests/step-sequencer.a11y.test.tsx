import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { StepSequencer, type StepSequencerPattern } from "@/components/ui/step-sequencer";

afterEach(cleanup);

const TRACKS = [
  { id: "kick", name: "Kick" },
  { id: "hat", name: "Hat" },
];

const rowOf = (container: HTMLElement, name: string) =>
  [...container.querySelectorAll("[role=row]")].find((row) => row.querySelector("[role=rowheader]")?.textContent === name) as HTMLElement;
const cellsOf = (container: HTMLElement, name: string) => [...rowOf(container, name).querySelectorAll<HTMLElement>("[role=gridcell][data-step]")];
const patternOf = (container: HTMLElement, name: string) =>
  cellsOf(container, name)
    .map((cell) => (cell.hasAttribute("data-accent") ? "X" : cell.hasAttribute("data-on") ? "x" : "."))
    .join("");

describe("StepSequencer", () => {
  test("passes axe, has one tab stop, and moves through the grid with the arrows", async () => {
    const { container, getByRole } = render(
      <StepSequencer tracks={TRACKS} steps={8} defaultValue={{ kick: "x...x...", hat: "..X...x." }} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    const grid = getByRole("grid", { name: "Step sequencer" });
    expect(grid.querySelectorAll("[role=row]").length).toBe(2);

    const kick = cellsOf(container, "Kick");
    expect(kick[0].getAttribute("aria-label")).toBe("Step 1, on");
    expect(cellsOf(container, "Hat")[2].getAttribute("aria-label")).toBe("Step 3, accent");
    expect(container.querySelectorAll("[tabindex='0']").length).toBe(1);
    expect(kick[0].getAttribute("tabindex")).toBe("0");

    kick[0].focus();
    fireEvent.keyDown(kick[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(kick[1]);
    fireEvent.keyDown(kick[1], { key: "ArrowDown" });
    expect(document.activeElement).toBe(cellsOf(container, "Hat")[1]);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "End" });
    // The row ends at its clear button.
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Clear Hat");
    expect(container.querySelectorAll("[tabindex='0']").length).toBe(1);

    // Focus that lands on a step another way, like a screen reader's cursor, moves the tab stop too.
    act(() => kick[3].focus());
    expect(kick[3].getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(kick[3], { key: "ArrowRight" });
    expect(document.activeElement).toBe(kick[4]);
  });

  test("Space cycles a step from off to on to accent to off, and Delete turns it off", () => {
    const changes: StepSequencerPattern[] = [];
    const { container } = render(<StepSequencer tracks={TRACKS} steps={4} onValueChange={(value) => changes.push(value)} />);
    const cell = cellsOf(container, "Kick")[1];
    cell.focus();
    fireEvent.keyDown(cell, { key: " " });
    expect(cell.getAttribute("aria-label")).toBe("Step 2, on");
    fireEvent.keyDown(cell, { key: "Enter" });
    expect(cell.getAttribute("aria-label")).toBe("Step 2, accent");
    fireEvent.keyDown(cell, { key: " " });
    expect(cell.getAttribute("aria-label")).toBe("Step 2");
    fireEvent.keyDown(cell, { key: " " });
    fireEvent.keyDown(cell, { key: "Delete" });
    expect(patternOf(container, "Kick")).toBe("....");
    expect(changes.map((value) => value.kick)).toEqual([".x..", ".X..", "....", ".x..", "...."]);
  });

  test("a press sets a step, and clear empties a track and then hides", () => {
    const { container, getByRole, queryByRole } = render(<StepSequencer tracks={TRACKS} steps={8} defaultValue={{ hat: "x.x....." }} />);
    const kick = cellsOf(container, "Kick");
    fireEvent.pointerDown(kick[0], { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(kick[0], { button: 0, pointerId: 1 });
    expect(patternOf(container, "Kick")).toBe("x.......");
    // Clear shows only when there is something to clear.
    expect(getByRole("button", { name: "Clear Hat" })).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Clear Hat" }));
    expect(patternOf(container, "Hat")).toBe("........");
    expect(queryByRole("button", { name: "Clear Hat" })).toBeNull();
  });

  test("an agent reads every track's pattern and sets a step, a track, or clears it", async () => {
    const agent = createAgent();
    const { container } = render(
      <StepSequencer label="Beat" tracks={TRACKS} steps={8} defaultValue={{ kick: "x...x..." }} playhead={2} />,
    );
    const entry = agent.snapshot().find((item) => item.component === "step-sequencer");
    expect(entry).toMatchObject({
      component: "step-sequencer",
      label: "Beat",
      value: { kick: "x...x...", hat: "........" },
      tracks: TRACKS,
      steps: 8,
      playingStep: 3,
      disabled: false,
      actions: ["setStep", "setTrack", "clearTrack"],
    });
    expect(cellsOf(container, "Kick")[2].hasAttribute("data-playing")).toBe(true);

    const run = (action: string, ...args: unknown[]) => act(() => agent.act({ steps: [{ ref: "Beat", action, args }] }));
    expect((await run("setStep", "Kick", 3, "accent")).ok).toBe(true);
    expect(patternOf(container, "Kick")).toBe("x.X.x...");
    expect((await run("setStep", "hat", 8, true)).ok).toBe(true);
    expect(patternOf(container, "Hat")).toBe(".......x");
    expect((await run("setTrack", "Hat", "x.x.x.xX")).ok).toBe(true);
    expect(patternOf(container, "Hat")).toBe("x.x.x.xX");
    expect((await run("clearTrack", "Kick")).ok).toBe(true);
    expect(patternOf(container, "Kick")).toBe("........");
  });

  test("an agent is refused unknown tracks, bad steps and patterns, a disabled grid, and a change the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [value, setValue] = useState<StepSequencerPattern>({ kick: "x..." });
      return (
        <StepSequencer
          label="Held"
          tracks={TRACKS}
          steps={4}
          value={value}
          onValueChange={(next, details) => {
            if (details.source === "agent") details.cancel();
            else setValue(next);
          }}
        />
      );
    }
    const { container, getByRole } = render(
      <div>
        <StepSequencer label="Grid" tracks={TRACKS} steps={4} />
        <StepSequencer label="Locked" tracks={TRACKS} steps={4} disabled />
        <Held />
      </div>,
    );
    for (const [action, args] of [
      ["setStep", ["Snare", 1, "on"]],
      ["setStep", ["Kick", 0, "on"]],
      ["setStep", ["Kick", 5, "on"]],
      ["setStep", ["Kick", 1.5, "on"]],
      ["setStep", ["Kick", 1, "loud"]],
      ["setTrack", ["Kick", "x..."+"x"]],
      ["setTrack", ["Kick", "x-x-"]],
      ["clearTrack", ["Bass"]],
    ] as const) {
      const result = await act(() => agent.act({ steps: [{ ref: "Grid", action, args: [...args] }] }));
      expect([action, args, result.ok]).toEqual([action, args, false]);
    }
    const unknown = await act(() => agent.act({ steps: [{ ref: "Grid", action: "clearTrack", args: ["Bass"] }] }));
    expect(unknown.error?.message).toBe('No track "Bass". Tracks: Kick, Hat.');
    expect(patternOf(getByRole("group", { name: "Grid" }), "Kick")).toBe("....");

    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "setStep", args: ["Kick", 1, "on"] }] }));
    expect(locked.ok).toBe(false);
    const lockedCell = cellsOf(getByRole("group", { name: "Locked" }), "Kick")[0];
    fireEvent.keyDown(lockedCell, { key: " " });
    fireEvent.pointerDown(lockedCell, { button: 0, pointerId: 1 });
    expect(patternOf(getByRole("group", { name: "Locked" }), "Kick")).toBe("....");

    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "setStep", args: ["Kick", 2, "on"] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toBe("The app kept the Kick pattern; the change was canceled.");
    const held = getByRole("group", { name: "Held" });
    expect(patternOf(held, "Kick")).toBe("x...");
    const cell = cellsOf(held, "Kick")[3];
    fireEvent.keyDown(cell, { key: " " });
    expect(patternOf(held, "Kick")).toBe("x..x");
    expect(container).toBeTruthy();
  });

  test("on a grid that scrolls, a tap sets a step on release and a swipe sets nothing", () => {
    const { container } = render(<StepSequencer tracks={TRACKS} steps={8} />);
    const scroller = container.querySelector("[data-step-grid]")?.parentElement as HTMLElement;
    Object.defineProperty(scroller, "scrollWidth", { value: 600 });
    Object.defineProperty(scroller, "clientWidth", { value: 300 });
    const cell = cellsOf(container, "Kick")[2];
    const touch = { button: 0, pointerId: 7, pointerType: "touch", clientX: 40, clientY: 20 };

    fireEvent.pointerDown(cell, touch);
    expect(patternOf(container, "Kick")).toBe("........");
    fireEvent.pointerCancel(cell, touch);
    fireEvent.pointerUp(cell, touch);
    expect(patternOf(container, "Kick")).toBe("........");

    fireEvent.pointerDown(cell, touch);
    fireEvent.pointerUp(cell, touch);
    expect(patternOf(container, "Kick")).toBe("..x.....");
  });

  test("a fast drag paints every step it passes, also when the app holds the pattern", () => {
    const changes: StepSequencerPattern[] = [];
    function Held() {
      const [value, setValue] = useState<StepSequencerPattern>({ kick: "........", hat: "........" });
      return (
        <StepSequencer
          tracks={TRACKS}
          steps={8}
          value={value}
          onValueChange={(next) => {
            changes.push(next);
            setValue(next);
          }}
        />
      );
    }
    const { container } = render(<Held />);
    const kick = cellsOf(container, "Kick");
    const original = document.elementFromPoint;
    // Each step is 30 px wide in this layout.
    document.elementFromPoint = (x: number) => kick[Math.floor(x / 30)] ?? null;
    try {
      fireEvent.pointerDown(kick[0], { button: 0, buttons: 1, pointerId: 3, pointerType: "mouse", clientX: 15, clientY: 10 });
      // One move from the first step to the sixth, then the release.
      fireEvent.pointerMove(document, { buttons: 1, pointerId: 3, pointerType: "mouse", clientX: 165, clientY: 10 });
      fireEvent.pointerUp(document, { pointerId: 3, pointerType: "mouse", clientX: 165, clientY: 10 });
    } finally {
      document.elementFromPoint = original;
    }
    expect(patternOf(container, "Kick")).toBe("xxxxxx..");
    // The press and then one change for the whole stroke.
    expect(changes.map((value) => value.kick)).toEqual(["x.......", "xxxxxx.."]);
  });
});
