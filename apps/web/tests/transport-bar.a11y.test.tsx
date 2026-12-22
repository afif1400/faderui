import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { TransportBar } from "@/components/ui/transport-bar";

afterEach(cleanup);

// 120 beats a minute in 4/4: a beat is 0.5 s and a bar 2 s, so 32 s is 16 bars.
const SONG = 32;

describe("TransportBar", () => {
  test("passes axe, names every control, and moves the playhead with the keys", async () => {
    const { container, getByRole } = render(<TransportBar duration={SONG} defaultLoopRange={{ start: 4, end: 8 }} />);
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Transport" })).toBeTruthy();
    for (const name of ["Skip back a bar", "Stop", "Play", "Record", "Loop", "Skip forward a bar", "Show bars and beats"]) {
      expect(getByRole("button", { name })).toBeTruthy();
    }
    const timeline = getByRole("slider", { name: "Position" });
    expect(timeline.getAttribute("aria-valuetext")).toBe("0:00 of 0:32");

    fireEvent.keyDown(timeline, { key: "ArrowRight" });
    expect(timeline.getAttribute("aria-valuenow")).toBe("1");
    fireEvent.keyDown(timeline, { key: "PageUp" });
    expect(timeline.getAttribute("aria-valuenow")).toBe("2");
    fireEvent.keyDown(timeline, { key: "End" });
    expect(timeline.getAttribute("aria-valuetext")).toBe("0:32 of 0:32");
    fireEvent.keyDown(timeline, { key: "Home" });
    expect(timeline.getAttribute("aria-valuenow")).toBe("0");

    // Space on the timeline plays and pauses.
    fireEvent.keyDown(timeline, { key: " " });
    expect(getByRole("button", { name: "Pause" })).toBeTruthy();
    fireEvent.keyDown(timeline, { key: " " });
    expect(getByRole("button", { name: "Play" })).toBeTruthy();

    // A loop end is a slider of its own that moves by beats.
    const loopStart = getByRole("slider", { name: "Loop start" });
    fireEvent.keyDown(loopStart, { key: "ArrowRight" });
    expect(loopStart.getAttribute("aria-valuenow")).toBe("4.5");
  });

  test("the buttons report what a person asked for, and the display switches format", () => {
    const { getByRole } = render(<TransportBar duration={SONG} defaultPosition={3.2} />);
    const timeline = getByRole("slider", { name: "Position" });
    fireEvent.click(getByRole("button", { name: "Skip forward a bar" }));
    expect(timeline.getAttribute("aria-valuenow")).toBe("4");
    fireEvent.click(getByRole("button", { name: "Skip back a bar" }));
    expect(timeline.getAttribute("aria-valuenow")).toBe("2");

    const record = getByRole("button", { name: "Record" });
    fireEvent.click(record);
    fireEvent.click(getByRole("button", { name: "Play" }));
    expect(record.getAttribute("aria-pressed")).toBe("true");
    expect(timeline.getAttribute("aria-valuetext")).toBe("0:02 of 0:32, recording");

    fireEvent.click(getByRole("button", { name: "Show bars and beats" }));
    expect(timeline.getAttribute("aria-valuetext")).toBe("Bar 2, beat 1 of 16 bars, recording");
    expect(getByRole("button", { name: "Show time" })).toBeTruthy();

    // Stop pauses, ends the take, and returns to the top.
    fireEvent.click(getByRole("button", { name: "Stop" }));
    expect(record.getAttribute("aria-pressed")).toBe("false");
    expect(getByRole("button", { name: "Play" })).toBeTruthy();
    expect(timeline.getAttribute("aria-valuetext")).toBe("Bar 1, beat 1 of 16 bars");
  });

  test("the app owns the clock: a move it does not pass back leaves the playhead", () => {
    const asked: number[] = [];
    function Clock() {
      const [position] = useState(6);
      return <TransportBar duration={SONG} position={position} onPositionChange={(next) => asked.push(next)} />;
    }
    const { getByRole } = render(<Clock />);
    const timeline = getByRole("slider", { name: "Position" });
    fireEvent.click(getByRole("button", { name: "Skip forward a bar" }));
    fireEvent.keyDown(timeline, { key: "ArrowLeft" });
    expect(asked).toEqual([8, 5]);
    expect(timeline.getAttribute("aria-valuenow")).toBe("6");
  });

  test("an agent reads its own entry and runs the transport, but starts no recording unless allowed", async () => {
    const agent = createAgent();
    const { getByRole } = render(<TransportBar label="Session" duration={SONG} defaultLoopRange={{ start: 4, end: 8 }} />);
    const entry = agent.snapshot().find((item) => item.component === "transport-bar");
    expect(entry).toMatchObject({
      component: "transport-bar",
      label: "Session",
      playing: false,
      recording: false,
      looping: false,
      position: 0,
      duration: SONG,
      loopRange: { start: 4, end: 8 },
      display: "time",
      agentCanRecord: false,
      disabled: false,
      actions: ["play", "pause", "stop", "seek", "skip", "setLooping", "setLoopRange", "setRecording"],
    });

    const run = (action: string, ...args: unknown[]) => act(() => agent.act({ steps: [{ ref: "Session", action, args }] }));
    const timeline = getByRole("slider", { name: "Position" });

    expect((await run("play")).ok).toBe(true);
    expect(getByRole("button", { name: "Pause" })).toBeTruthy();
    expect((await run("seek", 12.5)).ok).toBe(true);
    expect(timeline.getAttribute("aria-valuenow")).toBe("12.5");
    expect((await run("skip", "forward")).ok).toBe(true);
    expect(timeline.getAttribute("aria-valuenow")).toBe("14");
    expect((await run("setLoopRange", 16, 24)).ok).toBe(true);
    expect(getByRole("slider", { name: "Loop end" }).getAttribute("aria-valuenow")).toBe("24");
    expect((await run("setLooping", true)).ok).toBe(true);
    expect(getByRole("button", { name: "Loop" }).getAttribute("aria-pressed")).toBe("true");

    const refused = await run("setRecording", true);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("Recording by an agent is off");
    expect(getByRole("button", { name: "Record" }).getAttribute("aria-pressed")).toBe("false");

    // Stop while looping returns to the loop start.
    expect((await run("stop")).ok).toBe(true);
    expect(getByRole("button", { name: "Play" })).toBeTruthy();
    expect(timeline.getAttribute("aria-valuenow")).toBe("16");
  });

  test("with allowAgentRecording an agent may record, and it can always end a take", async () => {
    const agent = createAgent();
    const { getByRole } = render(
      <div>
        <TransportBar label="Allowed" duration={SONG} allowAgentRecording />
        <TransportBar label="Taking" duration={SONG} defaultRecording />
      </div>,
    );
    const on = await act(() => agent.act({ steps: [{ ref: "Allowed", action: "setRecording", args: [true] }] }));
    expect(on.ok).toBe(true);
    expect(getByRole("group", { name: "Allowed" }).querySelector("[aria-pressed='true'][aria-label='Record']")).toBeTruthy();
    const off = await act(() => agent.act({ steps: [{ ref: "Taking", action: "setRecording", args: [false] }] }));
    expect(off.ok).toBe(true);
    expect(getByRole("group", { name: "Taking" }).querySelector("[aria-label='Record']")?.getAttribute("aria-pressed")).toBe("false");
  });

  test("an agent is refused bad input, a disabled bar, and a change the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [playing, setPlaying] = useState(false);
      return (
        <TransportBar
          label="Held"
          duration={SONG}
          playing={playing}
          onPlayingChange={(next, details) => {
            if (details.source === "agent") details.cancel();
            else setPlaying(next);
          }}
        />
      );
    }
    const { getByRole } = render(
      <div>
        <TransportBar label="Song" duration={SONG} />
        <TransportBar label="Locked" duration={SONG} disabled />
        <Held />
      </div>,
    );
    for (const [action, args] of [
      ["seek", [40]],
      ["seek", [-1]],
      ["seek", ["start"]],
      ["skip", ["sideways"]],
      ["setLoopRange", [10, 10.2]],
      ["setLoopRange", [4, 40]],
      ["setLooping", ["yes"]],
    ] as const) {
      const result = await act(() => agent.act({ steps: [{ ref: "Song", action, args: [...args] }] }));
      expect([action, args, result.ok]).toEqual([action, args, false]);
    }
    expect(getByRole("group", { name: "Song" }).querySelector("[role=slider]")?.getAttribute("aria-valuenow")).toBe("0");

    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "play" }] }));
    expect(locked.ok).toBe(false);
    const lockedPlay = getByRole("group", { name: "Locked" }).querySelector("[aria-label='Play']") as HTMLElement;
    fireEvent.click(lockedPlay);
    expect(lockedPlay.getAttribute("aria-label")).toBe("Play");

    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "play" }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("The app kept the transport stopped");
    const heldPlay = getByRole("group", { name: "Held" }).querySelector("[aria-label='Play']") as HTMLElement;
    expect(heldPlay).toBeTruthy();
    fireEvent.click(heldPlay);
    expect(getByRole("group", { name: "Held" }).querySelector("[aria-label='Pause']")).toBeTruthy();
  });

  test("without a loop there are no loop handles, and without a length no timeline", () => {
    const { queryByRole, rerender } = render(<TransportBar duration={SONG} />);
    expect(queryByRole("slider", { name: "Loop start" })).toBeNull();
    rerender(<TransportBar duration={0} />);
    expect(queryByRole("slider", { name: "Position" })).toBeNull();
  });

  test("an agent's stop is reported as its own for recording and playing", async () => {
    const reasons: string[] = [];
    const agent = createAgent();
    render(
      <TransportBar
        label="Take"
        duration={SONG}
        defaultPlaying
        defaultRecording
        onPlayingChange={(_, details) => reasons.push(`playing ${details.reason}`)}
        onRecordingChange={(_, details) => reasons.push(`recording ${details.reason}`)}
      />,
    );
    await act(() => agent.act({ steps: [{ ref: "Take", action: "stop" }] }));
    expect(reasons).toEqual(["recording imperative", "playing imperative"]);
  });
});
