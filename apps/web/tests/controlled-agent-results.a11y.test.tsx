import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { type ReactElement, useState } from "react";
import { ScrubNumber } from "@/components/micro/scrub-number";
import { ChannelFader } from "@/components/ui/channel-fader";
import { type EqBand, EqCurve } from "@/components/ui/eq-curve";
import { JogWheel } from "@/components/ui/jog-wheel";
import { Knob } from "@/components/ui/knob";
import { StepSequencer, type StepSequencerPattern } from "@/components/ui/step-sequencer";
import { TapTempo } from "@/components/ui/tap-tempo";
import { TransportBar } from "@/components/ui/transport-bar";
import { WaveformScrubber } from "@/components/ui/waveform-scrubber";
import { XYPad } from "@/components/ui/xy-pad";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// The bridge waits for the app outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

/** Holds the value as an app does; with `keep` it ignores every change without canceling it. */
function Held<T>({ start, keep, children }: { start: T; keep: boolean; children: (value: T, set: (next: T) => void) => ReactElement }) {
  const [value, setValue] = useState(start);
  return children(value, (next) => {
    if (!keep) setValue(next);
  });
}

const BANDS: EqBand[] = [{ id: "mid", type: "bell", frequency: 1000, gain: -4, q: 1 }];
const PEAKS = Array.from({ length: 64 }, (_, i) => (i % 8) / 8);

type Case = {
  name: string;
  view: (keep: boolean) => ReactElement;
  action: string;
  args: unknown[];
  /** The key an agent reads the change from, and what it holds after. */
  key: string;
  after: unknown;
  /** What the step answers when the app takes the change. Default: nothing */
  result?: unknown;
  /** A step the bridge passes whatever it answers says in words that the app has not taken it. */
  words?: string;
};

const knob = (keep: boolean) => <Held start={20} keep={keep}>{(value, set) => <Knob label="Held" value={value} onValueChange={set} />}</Held>;
const scrub = (keep: boolean) => <Held start={20} keep={keep}>{(value, set) => <ScrubNumber label="Held" value={value} onValueChange={set} />}</Held>;
const pad = (keep: boolean) => (
  <Held start={{ x: 10, y: 20 }} keep={keep}>{(value, set) => <XYPad label="Held" value={value} onValueChange={set} />}</Held>
);
const muted = (start: boolean) => (keep: boolean) => (
  <Held start={start} keep={keep}>{(value, set) => <ChannelFader name="Held" muted={value} onMutedChange={set} />}</Held>
);
const grid = (keep: boolean) => (
  <Held<StepSequencerPattern> start={{ kick: "x..............." }} keep={keep}>
    {(value, set) => <StepSequencer label="Held" tracks={[{ id: "kick", name: "Kick" }]} value={value} onValueChange={set} />}
  </Held>
);
const playing = (start: boolean) => (keep: boolean) => (
  <Held start={start} keep={keep}>
    {(value, set) => <TransportBar label="Held" duration={60} defaultPosition={10} playing={value} onPlayingChange={set} />}
  </Held>
);
const playhead = (keep: boolean) => (
  <Held start={10} keep={keep}>{(value, set) => <TransportBar label="Held" duration={60} position={value} onPositionChange={set} />}</Held>
);
const transport = (over: object) => ({ playing: false, recording: false, looping: false, position: 10, ...over });

const CASES: Case[] = [
  { name: "Knob setValue", view: knob, action: "setValue", args: [50], key: "value", after: 50, result: 50 },
  { name: "Knob increment", view: knob, action: "increment", args: [], key: "value", after: 21, result: 21 },
  { name: "Knob reset", view: knob, action: "reset", args: [], key: "value", after: 0, result: 0, words: "still at 20" },
  { name: "Scrub Number setValue", view: scrub, action: "setValue", args: [50], key: "value", after: 50, result: 50 },
  { name: "Scrub Number increment", view: scrub, action: "increment", args: [], key: "value", after: 21, result: 21 },
  {
    name: "XY Pad setValue",
    view: pad,
    action: "setValue",
    args: [30, 40],
    key: "value",
    after: { x: 30, y: 40 },
    result: { x: 30, y: 40 },
    words: "still at 10, 20",
  },
  { name: "XY Pad setX", view: pad, action: "setX", args: [30], key: "value", after: { x: 30, y: 20 }, result: { x: 30, y: 20 } },
  {
    name: "Channel Fader setLevel",
    view: (keep) => <Held start={-10} keep={keep}>{(value, set) => <ChannelFader name="Held" level={value} onLevelChange={set} />}</Held>,
    action: "setLevel",
    args: [-6],
    key: "level",
    after: -6,
    result: -6,
  },
  { name: "Channel Fader mute", view: muted(false), action: "setMuted", args: [true], key: "muted", after: true },
  { name: "Channel Fader unmute", view: muted(true), action: "setMuted", args: [false], key: "muted", after: false },
  {
    name: "Step Sequencer setStep",
    view: grid,
    action: "setStep",
    args: ["kick", 2, "on"],
    key: "value",
    after: { kick: "xx.............." },
    result: "xx..............",
  },
  {
    name: "Step Sequencer setTrack",
    view: grid,
    action: "setTrack",
    args: ["kick", "x...x...x...x..."],
    key: "value",
    after: { kick: "x...x...x...x..." },
    result: "x...x...x...x...",
  },
  {
    name: "Step Sequencer clearTrack",
    view: grid,
    action: "clearTrack",
    args: ["kick"],
    key: "value",
    after: { kick: "................" },
    result: "................",
    words: 'still "x..............."',
  },
  {
    name: "Transport Bar play",
    view: playing(false),
    action: "play",
    args: [],
    key: "playing",
    after: true,
    result: transport({ playing: true }),
    words: "not started playing",
  },
  {
    name: "Transport Bar pause",
    view: playing(true),
    action: "pause",
    args: [],
    key: "playing",
    after: false,
    result: transport({}),
    words: "still playing",
  },
  { name: "Transport Bar seek", view: playhead, action: "seek", args: [30], key: "position", after: 30, result: transport({ position: 30 }) },
  { name: "Transport Bar skip", view: playhead, action: "skip", args: ["forward"], key: "position", after: 12, result: transport({ position: 12 }) },
  { name: "Transport Bar stop", view: playhead, action: "stop", args: [], key: "position", after: 0, result: transport({ position: 0 }) },
  {
    name: "Transport Bar setLoopRange",
    view: (keep) => (
      <Held start={{ start: 0, end: 8 }} keep={keep}>
        {(value, set) => <TransportBar label="Held" duration={60} loopRange={value} onLoopRangeChange={set} />}
      </Held>
    ),
    action: "setLoopRange",
    args: [4, 12],
    key: "loopRange",
    after: { start: 4, end: 12 },
    result: { start: 4, end: 12 },
    words: "still 0 to 8 seconds",
  },
  {
    name: "Jog Wheel step",
    view: (keep) => <Held start={79} keep={keep}>{(value, set) => <JogWheel label="Held" value={value} onValueChange={set} />}</Held>,
    action: "step",
    args: [3],
    key: "value",
    after: 82,
  },
  {
    name: "Tap Tempo setBpm",
    view: (keep) => <Held start={96} keep={keep}>{(value, set) => <TapTempo label="Held" bpm={value} onBpmChange={set} />}</Held>,
    action: "setBpm",
    args: [140],
    key: "bpm",
    after: 140,
  },
  {
    name: "EQ Curve setBand",
    view: (keep) => <Held start={BANDS} keep={keep}>{(value, set) => <EqCurve label="Held" value={value} onValueChange={set} />}</Held>,
    action: "setBand",
    args: ["mid", { gain: 6 }],
    key: "value",
    after: [expect.objectContaining({ id: "mid", gain: 6 })],
  },
  {
    name: "Waveform Scrubber seek",
    view: (keep) => (
      <Held start={17} keep={keep}>
        {(value, set) => <WaveformScrubber label="Held" peaks={PEAKS} duration={34} position={value} onPositionChange={set} />}
      </Held>
    ),
    action: "seek",
    args: [30],
    key: "position",
    after: 30,
  },
];

describe("an agent's step on a value the app holds", () => {
  for (const { name, view, action, args, key, after, result, words } of CASES) {
    test(`${name}: the result never carries the old value, and a change the app ignores ${words ? "is told in words" : "fails"}`, async () => {
      const agent = createAgent();
      const entry = () => agent.snapshot().find((item) => item.actions?.includes(action) && !item.offPage) as Record<string, unknown> & { ref: string };

      render(view(false));
      const took = await agent.act({ steps: [{ ref: entry().ref, action, args }] });
      expect(took.ok).toBe(true);
      expect(took.steps[0]?.result as unknown).toEqual(result);
      expect(entry()[key]).toEqual(after);
      cleanup();

      render(view(true));
      const before = entry()[key];
      const kept = await agent.act({ steps: [{ ref: entry().ref, action, args }] });
      if (words) expect(String(kept.steps[0]?.result)).toContain(words);
      else expect(kept.ok).toBe(false);
      expect(entry()[key]).toEqual(before);
    });
  }

  test("Transport Bar commits the position the step moved to", async () => {
    const agent = createAgent();
    const commits: number[] = [];
    render(
      <Held start={10} keep={false}>
        {(value, set) => (
          <TransportBar label="Held" duration={60} position={value} onPositionChange={set} onPositionCommit={(position) => commits.push(position)} />
        )}
      </Held>,
    );
    const { ref } = agent.snapshot().find((item) => item.actions?.includes("seek")) as { ref: string };
    await agent.act({ steps: [{ ref, action: "seek", args: [30] }, { ref, action: "stop", args: [] }] });
    expect(commits).toEqual([30, 0]);
  });
});
