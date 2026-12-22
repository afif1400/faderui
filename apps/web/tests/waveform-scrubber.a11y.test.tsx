import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { peaksFromAudioBuffer, type WaveformRange, WaveformScrubber } from "@/components/ui/waveform-scrubber";

afterEach(cleanup);

const PEAKS = Array.from({ length: 400 }, (_, i) => Math.abs(Math.sin(i / 9)) * 0.8);
const MARKERS = [
  { id: "verse", time: 20, label: "Verse" },
  { id: "chorus", time: 62, label: "Chorus" },
];

describe("WaveformScrubber", () => {
  test("passes axe and seeks with the slider keys", async () => {
    const commits: number[] = [];
    const { container, getByRole } = render(
      <WaveformScrubber label="Take 3" peaks={PEAKS} duration={225} defaultPosition={62} markers={MARKERS} onPositionCommit={(v) => commits.push(v)} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Take 3" })).toBeTruthy();

    const surface = getByRole("slider", { name: "Position" });
    expect(surface.getAttribute("aria-valuenow")).toBe("62");
    expect(surface.getAttribute("aria-valuemax")).toBe("225");
    expect(surface.getAttribute("aria-valuetext")).toBe("1:02 of 3:45");

    fireEvent.keyDown(surface, { key: "ArrowRight" });
    expect(surface.getAttribute("aria-valuenow")).toBe("63");
    fireEvent.keyDown(surface, { key: "ArrowDown" });
    expect(surface.getAttribute("aria-valuenow")).toBe("62");
    fireEvent.keyDown(surface, { key: "PageUp" });
    expect(surface.getAttribute("aria-valuenow")).toBe("72");
    fireEvent.keyDown(surface, { key: "PageDown" });
    fireEvent.keyDown(surface, { key: "PageDown" });
    expect(surface.getAttribute("aria-valuenow")).toBe("52");
    fireEvent.keyDown(surface, { key: "End" });
    expect(surface.getAttribute("aria-valuetext")).toBe("3:45 of 3:45");
    fireEvent.keyDown(surface, { key: "ArrowRight" });
    expect(surface.getAttribute("aria-valuenow")).toBe("225");
    fireEvent.keyDown(surface, { key: "Home" });
    expect(surface.getAttribute("aria-valuenow")).toBe("0");
    expect(commits).toEqual([63, 62, 72, 62, 52, 225, 0]);

    // A marker is a button that jumps to its point.
    fireEvent.click(getByRole("button", { name: "Chorus, 1:02" }));
    expect(surface.getAttribute("aria-valuenow")).toBe("62");
  });

  test("the selection ends are sliders that keep the part at least minRange long", () => {
    const { getByRole, queryByRole } = render(
      <WaveformScrubber aria-label="Clip" peaks={PEAKS} duration={60} defaultRange={{ start: 10, end: 12 }} minRange={1} selectable />,
    );
    const start = getByRole("slider", { name: "Selection start" });
    const end = getByRole("slider", { name: "Selection end" });
    expect(start.getAttribute("aria-valuetext")).toBe("0:10");
    fireEvent.keyDown(start, { key: "ArrowRight" });
    expect(start.getAttribute("aria-valuenow")).toBe("11");
    fireEvent.keyDown(start, { key: "ArrowRight" });
    expect(start.getAttribute("aria-valuenow")).toBe("11");
    fireEvent.keyDown(end, { key: "End" });
    expect(end.getAttribute("aria-valuenow")).toBe("60");

    fireEvent.click(getByRole("button", { name: "Clear selection" }));
    expect(queryByRole("slider", { name: "Selection start" })).toBeNull();
  });

  test("without selectable, a range passed in has handles but no clear button", () => {
    const { getByRole, queryByRole } = render(<WaveformScrubber aria-label="Clip" peaks={PEAKS} duration={60} defaultRange={{ start: 5, end: 9 }} />);
    expect(getByRole("slider", { name: "Selection end" })).toBeTruthy();
    expect(queryByRole("button", { name: "Clear selection" })).toBeNull();
  });

  test("an empty clip and empty peaks render one slider that stays at 0", () => {
    const { getByRole } = render(<WaveformScrubber aria-label="Empty" peaks={[]} duration={0} />);
    const surface = getByRole("slider", { name: "Position" });
    fireEvent.keyDown(surface, { key: "ArrowRight" });
    expect(surface.getAttribute("aria-valuenow")).toBe("0");
  });

  test("an agent reads its own entry, seeks, jumps to a marker, and sets and clears the selection", async () => {
    const agent = createAgent();
    const { getByRole, queryByRole } = render(<WaveformScrubber label="Interview" peaks={PEAKS} duration={120} markers={MARKERS} selectable />);
    const surface = getByRole("slider", { name: "Position" });

    const entry = agent.snapshot().find((item) => item.component === "waveform-scrubber");
    expect(entry).toMatchObject({
      component: "waveform-scrubber",
      label: "Interview",
      position: 0,
      duration: 120,
      range: null,
      markers: [
        { id: "verse", label: "Verse", time: 20 },
        { id: "chorus", label: "Chorus", time: 62 },
      ],
      disabled: false,
      actions: ["seek", "seekToMarker", "setRange", "clearRange"],
    });

    const seek = await act(() => agent.act({ steps: [{ ref: "Interview", action: "seek", args: [33.5] }] }));
    expect(seek.ok).toBe(true);
    expect(surface.getAttribute("aria-valuenow")).toBe("33.5");

    const jump = await act(() => agent.act({ steps: [{ ref: "Interview", action: "seekToMarker", args: ["chorus"] }] }));
    expect(jump.ok).toBe(true);
    expect(surface.getAttribute("aria-valuenow")).toBe("62");

    const set = await act(() => agent.act({ steps: [{ ref: "Interview", action: "setRange", args: [40, 70] }] }));
    expect(set.ok).toBe(true);
    expect(getByRole("slider", { name: "Selection start" }).getAttribute("aria-valuenow")).toBe("40");
    expect(getByRole("slider", { name: "Selection end" }).getAttribute("aria-valuenow")).toBe("70");

    const clear = await act(() => agent.act({ steps: [{ ref: "Interview", action: "clearRange" }] }));
    expect(clear.ok).toBe(true);
    expect(queryByRole("slider", { name: "Selection start" })).toBeNull();
  });

  test("an agent is refused outside the clip, for a backward or short selection, a missing marker, when disabled, and when the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [position, setPosition] = useState(8);
      const [range, setRange] = useState<WaveformRange | null>(null);
      return (
        <WaveformScrubber
          label="Held"
          peaks={PEAKS}
          duration={30}
          position={position}
          range={range}
          onPositionChange={(next, details) => (details.source === "agent" ? details.cancel() : setPosition(next))}
          onRangeChange={(next, details) => (details.source === "agent" ? details.cancel() : setRange(next))}
        />
      );
    }
    const { getAllByRole } = render(
      <div>
        <WaveformScrubber label="Open" peaks={PEAKS} duration={30} markers={MARKERS.slice(0, 1)} minRange={2} />
        <WaveformScrubber label="Locked" peaks={PEAKS} duration={30} disabled />
        <Held />
      </div>,
    );
    const [open, locked, held] = getAllByRole("slider", { name: "Position" });

    for (const [action, args] of [
      ["seek", [31]],
      ["seek", [-1]],
      ["seek", ["soon"]],
      ["setRange", [10, 5]],
      ["setRange", [10, 11]],
      ["seekToMarker", ["Bridge"]],
      ["clearRange", []],
    ] as const) {
      const result = await act(() => agent.act({ steps: [{ ref: "Open", action, args: [...args] }] }));
      expect(result.ok).toBe(false);
    }
    const missing = await act(() => agent.act({ steps: [{ ref: "Open", action: "seekToMarker", args: ["Bridge"] }] }));
    expect(missing.error?.message).toContain("Markers: Verse");
    expect(open.getAttribute("aria-valuenow")).toBe("0");

    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(locked, { key: "ArrowRight" });
    expect(locked.getAttribute("aria-valuenow")).toBe("0");
    const refused = await act(() => agent.act({ steps: [{ ref: "Locked", action: "seek", args: [4] }] }));
    expect(refused.ok).toBe(false);
    expect(locked.getAttribute("aria-valuenow")).toBe("0");

    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "seek", args: [20] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("kept the playhead at 8");
    expect(held.getAttribute("aria-valuenow")).toBe("8");
    const keptRange = await act(() => agent.act({ steps: [{ ref: "Held", action: "setRange", args: [2, 6] }] }));
    expect(keptRange.ok).toBe(false);
    expect(keptRange.error?.message).toContain("without a selection");
    // A person's change still goes through the same app.
    fireEvent.keyDown(held, { key: "ArrowRight" });
    expect(held.getAttribute("aria-valuenow")).toBe("9");
  });

  test("peaksFromAudioBuffer takes the loudest sample of each slice across channels", () => {
    const left = new Float32Array([0, 0.2, -0.9, 0.1, 0.3, 0.05, 0, 0]);
    const right = new Float32Array([0.5, 0, 0, 0, -0.4, 0, 0, 1.4]);
    const buffer = { length: 8, numberOfChannels: 2, getChannelData: (n: number) => (n === 0 ? left : right) } as unknown as AudioBuffer;
    const peaks = peaksFromAudioBuffer(buffer, 4);
    expect(peaks.map((p) => Math.round(p * 100) / 100)).toEqual([0.5, 0.9, 0.4, 1]);
    expect(peaksFromAudioBuffer({ length: 0, numberOfChannels: 1, getChannelData: () => new Float32Array() } as unknown as AudioBuffer, 3)).toEqual([0, 0, 0]);
  });
});
