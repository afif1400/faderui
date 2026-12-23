import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { TapTempo, tempoFromTaps } from "@/components/ui/tap-tempo";

afterEach(cleanup);

/** Tap times every `gap` milliseconds from `start`. */
const steady = (count: number, gap: number, start = 0) => Array.from({ length: count }, (_, i) => start + i * gap);

describe("tempoFromTaps", () => {
  test("needs two taps and reads a steady beat exactly", () => {
    expect(tempoFromTaps([])).toBeNull();
    expect(tempoFromTaps([1000])).toBeNull();
    expect(tempoFromTaps([0, 500])).toBe(120);
    expect(tempoFromTaps(steady(8, 468.75))).toBe(128);
    expect(tempoFromTaps(steady(6, 600))).toBe(100);
  });

  test("averages small timing jitter", () => {
    // Gaps of 495, 510, 493 and 505 ms: a mean of 500.75 ms is 119.8 BPM.
    expect(tempoFromTaps([0, 495, 1005, 1498, 2003])).toBe(119.8);
  });

  test("ignores a stray extra tap and a missed one", () => {
    // An extra tap at 1730 splits one beat into 230 and 270 ms.
    expect(tempoFromTaps([0, 500, 1000, 1500, 1730, 2000, 2500, 3000])).toBe(120);
    // A missed tap leaves one 1000 ms gap among 500s.
    expect(tempoFromTaps([0, 500, 1000, 2000, 2500, 3000, 3500])).toBe(120);
  });

  test("starts a new count after a pause", () => {
    // 120 BPM, a 4 second pause, then 100 BPM: only the new taps count.
    expect(tempoFromTaps([0, 500, 1000, 1500, 5500, 6100, 6700])).toBe(100);
    // Right after the pause there is one tap, so no beat yet.
    expect(tempoFromTaps([0, 500, 1000, 1500, 5500])).toBeNull();
    expect(tempoFromTaps([0, 500, 1000, 1500, 2300], { resetAfter: 700 })).toBeNull();
    // After fast taps, a stop of 1.3 seconds is a pause even though it is shorter than resetAfter.
    expect(tempoFromTaps([0, 400, 800, 1200, 2500, 3100, 3700])).toBe(100);
    // A missed tap is not a pause: twice the beat keeps the count going.
    expect(tempoFromTaps([0, 400, 800, 1600, 2000])).toBe(150);
  });

  test("follows a change of tempo as newer taps take over", () => {
    const slow = steady(12, 600);
    const fast = steady(12, 500, slow[slow.length - 1] + 500);
    expect(tempoFromTaps([...slow, ...fast])).toBe(120);
  });

  test("keeps to the limits", () => {
    // 400 BPM taps are faster than the fastest tempo: no beat at all.
    expect(tempoFromTaps(steady(6, 150), { max: 300 })).toBeNull();
    // 50 BPM is slower than a 60 BPM floor.
    expect(tempoFromTaps(steady(4, 1200), { min: 60 })).toBeNull();
    expect(tempoFromTaps(steady(4, 1200), { min: 40 })).toBe(50);
  });
});

/** Taps the pad with key presses at set times on the event clock. */
function keyTaps(pad: HTMLElement, times: number[], key = " ") {
  for (const time of times) {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    Object.defineProperty(event, "timeStamp", { value: time });
    act(() => {
      pad.dispatchEvent(event);
    });
  }
}

describe("TapTempo", () => {
  test("passes axe, taps with Space and Enter, and a held key does not count", async () => {
    const taps: number[] = [];
    const { container, getByRole } = render(<TapTempo label="Song" defaultBpm={90} onTap={(time) => taps.push(time)} />);
    expect((await axe(container)).violations).toEqual([]);
    const pad = getByRole("button", { name: "Tap" });
    const field = getByRole("spinbutton", { name: "Tempo in BPM" });
    expect(field.getAttribute("aria-valuenow")).toBe("90");
    expect(field.getAttribute("aria-valuetext")).toBe("90 BPM");

    keyTaps(pad, [10000, 10500]);
    // A key held down repeats; the repeats are not taps.
    const held = new KeyboardEvent("keydown", { key: " ", repeat: true, bubbles: true, cancelable: true });
    Object.defineProperty(held, "timeStamp", { value: 10600 });
    act(() => {
      pad.dispatchEvent(held);
    });
    keyTaps(pad, [11000], "Enter");
    expect(taps).toEqual([10000, 10500, 11000]);
    expect(field.getAttribute("aria-valuenow")).toBe("120");
  });

  test("a pointer press taps, and its click does not tap twice", () => {
    const taps: number[] = [];
    const { getByRole } = render(<TapTempo aria-label="Tempo" onTap={(time) => taps.push(time)} />);
    const pad = getByRole("button", { name: "Tap" });
    fireEvent.pointerDown(pad, { pointerType: "mouse", button: 0 });
    fireEvent.click(pad, { detail: 1 });
    expect(taps).toHaveLength(1);
    // A click with no pointer behind it, as a screen reader sends, taps.
    fireEvent.click(pad, { detail: 0 });
    expect(taps).toHaveLength(2);
  });

  test("the field takes a typed tempo, keeps it in the limits, and steps with keys", () => {
    const { getByRole } = render(<TapTempo aria-label="Tempo" defaultBpm={100} min={40} max={200} />);
    const field = getByRole("spinbutton", { name: "Tempo in BPM" }) as HTMLInputElement;
    act(() => field.focus());
    fireEvent.input(field, { target: { value: "87.5" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field.getAttribute("aria-valuenow")).toBe("87.5");
    expect(field.value).toBe("87.5");
    fireEvent.keyDown(field, { key: "ArrowUp" });
    expect(field.getAttribute("aria-valuenow")).toBe("88");
    fireEvent.keyDown(field, { key: "ArrowUp", shiftKey: true });
    expect(field.getAttribute("aria-valuenow")).toBe("98");
    fireEvent.keyDown(field, { key: "End" });
    expect(field.getAttribute("aria-valuenow")).toBe("200");

    fireEvent.input(field, { target: { value: "500" } });
    fireEvent.blur(field);
    expect(field.getAttribute("aria-valuenow")).toBe("200");
    fireEvent.input(field, { target: { value: "fast" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field.getAttribute("aria-valuenow")).toBe("200");
    expect(field.value).toBe("200.0");
    // Escape drops what was typed.
    fireEvent.input(field, { target: { value: "60" } });
    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.blur(field);
    expect(field.getAttribute("aria-valuenow")).toBe("200");
  });

  test("a typed tempo is set on leaving the field, whichever key came last", () => {
    for (const key of ["Tab", "Shift", "ArrowLeft"]) {
      const commits: number[] = [];
      const { getByRole, unmount } = render(<TapTempo aria-label="Tempo" defaultBpm={96} onBpmCommit={(bpm) => commits.push(bpm)} />);
      const field = getByRole("spinbutton", { name: "Tempo in BPM" }) as HTMLInputElement;
      act(() => field.focus());
      fireEvent.input(field, { target: { value: "140" } });
      fireEvent.keyDown(field, { key });
      act(() => getByRole("button", { name: "Half" }).focus());
      expect([key, field.value, commits]).toEqual([key, "140.0", [140]]);
      unmount();
    }
  });

  test("Half and Double change the tempo and stop at the limits", async () => {
    const { container, getByRole } = render(<TapTempo aria-label="Tempo" defaultBpm={140} max={300} min={40} />);
    const field = getByRole("spinbutton", { name: "Tempo in BPM" });
    const half = getByRole("button", { name: "Half" });
    const double = getByRole("button", { name: "Double" });
    fireEvent.click(double);
    expect(field.getAttribute("aria-valuenow")).toBe("280");
    expect(double.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(double);
    expect(field.getAttribute("aria-valuenow")).toBe("280");
    fireEvent.click(half);
    fireEvent.click(half);
    fireEvent.click(half);
    expect(field.getAttribute("aria-valuenow")).toBe("70");
    expect(half.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(half);
    expect(field.getAttribute("aria-valuenow")).toBe("70");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a tempo the app cancels stays where it was", () => {
    const seen: number[] = [];
    function Held() {
      const [bpm, setBpm] = useState(120);
      return (
        <TapTempo
          aria-label="Held"
          bpm={bpm}
          onBpmChange={(next, details) => {
            seen.push(next);
            // The app only takes tempos up to 150.
            if (next > 150) details.cancel();
            else setBpm(next);
          }}
        />
      );
    }
    const { getByRole } = render(<Held />);
    const field = getByRole("spinbutton", { name: "Tempo in BPM" });
    keyTaps(getByRole("button", { name: "Tap" }), [0, 300, 600]);
    // Taps 300 ms apart ask for 200 BPM twice; both are refused.
    expect(seen).toEqual([200, 200]);
    expect(field.getAttribute("aria-valuenow")).toBe("120");
    fireEvent.click(getByRole("button", { name: "Double" }));
    expect(field.getAttribute("aria-valuenow")).toBe("120");
  });

  test("disabled blocks taps, typing and the buttons", () => {
    const taps: number[] = [];
    const { getByRole } = render(<TapTempo aria-label="Locked" defaultBpm={100} disabled onTap={(time) => taps.push(time)} />);
    const pad = getByRole("button", { name: "Tap" });
    expect(pad.getAttribute("aria-disabled")).toBe("true");
    keyTaps(pad, [0, 500, 1000]);
    const field = getByRole("spinbutton", { name: "Tempo in BPM" });
    fireEvent.keyDown(field, { key: "ArrowUp" });
    fireEvent.click(getByRole("button", { name: "Double" }));
    expect(taps).toEqual([]);
    expect(field.getAttribute("aria-valuenow")).toBe("100");
  });

  test("an agent reads the tempo and its limits and sets it", async () => {
    const agent = createAgent();
    const { getByRole } = render(<TapTempo label="Click track" defaultBpm={96} min={40} max={220} />);
    const entry = agent.snapshot().find((item) => item.component === "tap-tempo");
    expect(entry).toMatchObject({ component: "tap-tempo", label: "Click track", bpm: 96, min: 40, max: 220, disabled: false, actions: ["setBpm"] });
    const set = await act(() => agent.act({ steps: [{ ref: "Click track", action: "setBpm", args: [128.5] }] }));
    expect(set.ok).toBe(true);
    expect(getByRole("spinbutton", { name: "Tempo in BPM" }).getAttribute("aria-valuenow")).toBe("128.5");
  });

  test("an agent is refused a bad tempo, a disabled control and a canceled change", async () => {
    const agent = createAgent();
    function Held() {
      const [bpm, setBpm] = useState(120);
      return (
        <TapTempo
          label="Held"
          bpm={bpm}
          onBpmChange={(next, details) => {
            if (next > 150) details.cancel();
            else setBpm(next);
          }}
        />
      );
    }
    const { getAllByRole } = render(
      <div>
        <TapTempo label="Open" defaultBpm={100} min={40} max={200} />
        <TapTempo label="Locked" defaultBpm={100} disabled />
        <Held />
      </div>,
    );
    for (const args of [[300], [10], ["fast"], [Number.NaN]]) {
      const result = await act(() => agent.act({ steps: [{ ref: "Open", action: "setBpm", args }] }));
      expect(result.ok).toBe(false);
    }
    const fields = getAllByRole("spinbutton", { name: "Tempo in BPM" });
    expect(fields[0].getAttribute("aria-valuenow")).toBe("100");
    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "setBpm", args: [90] }] }));
    expect(locked.ok).toBe(false);
    expect(fields[1].getAttribute("aria-valuenow")).toBe("100");
    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "setBpm", args: [180] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("kept the tempo at 120 BPM");
    expect(fields[2].getAttribute("aria-valuenow")).toBe("120");
  });
});
