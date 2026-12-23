import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useState } from "react";
import { ChannelFader } from "@/components/ui/channel-fader";
import { type EqBand, EqCurve } from "@/components/ui/eq-curve";
import { Knob } from "@/components/ui/knob";
import { TapTempo } from "@/components/ui/tap-tempo";
import { TransportBar } from "@/components/ui/transport-bar";
import { WaveformScrubber } from "@/components/ui/waveform-scrubber";
import { XYPad } from "@/components/ui/xy-pad";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// act() would render the app's change before the commit is read, which hides a commit that comes too soon.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

/** Holds the value as an app does, and leaves out a change that `takes` turns down, without canceling it. */
function Held<T>({ start, takes = () => true, children }: { start: T; takes?: (next: T) => boolean; children: (value: T, set: (next: T) => void) => ReactElement }) {
  const [value, setValue] = useState(start);
  return children(value, (next) => {
    if (takes(next)) setValue(next);
  });
}

const BANDS: EqBand[] = [{ id: "mid", type: "bell", frequency: 1000, gain: -4, q: 1 }];
const PEAKS = Array.from({ length: 64 }, (_, i) => (i % 8) / 8);
const MARKERS = [{ id: "drop", label: "Drop", time: 40 }];

type Commit = (value: unknown) => void;
const transport = (commit: Commit, takes?: (next: number) => boolean) => (
  <Held start={10} takes={takes}>
    {(value, set) => <TransportBar label="Held" duration={60} position={value} onPositionChange={set} onPositionCommit={commit} />}
  </Held>
);
const waveform = (commit: Commit) => (
  <Held start={20}>
    {(value, set) => (
      <WaveformScrubber label="Held" peaks={PEAKS} markers={MARKERS} duration={60} position={value} onPositionChange={set} onPositionCommit={commit} />
    )}
  </Held>
);
const pad = (commit: Commit) => (
  <Held start={{ x: 10, y: 10 }}>{(value, set) => <XYPad label="Held" value={value} onValueChange={set} onValueCommit={commit} />}</Held>
);
const tempo = (commit: Commit) => (
  <Held start={96}>{(value, set) => <TapTempo label="Held" bpm={value} onBpmChange={set} onBpmCommit={commit} />}</Held>
);
const eq = (commit: Commit) => (
  <Held start={BANDS}>{(value, set) => <EqCurve label="Held" value={value} onValueChange={set} onValueCommit={commit} />}</Held>
);
const band = (over: Partial<EqBand>) => [expect.objectContaining({ id: "mid", ...over })];

const slider = () => screen.getAllByRole("slider")[0] as HTMLElement;
const key = (name: string) => () => fireEvent.keyDown(slider(), { key: name });
const tempoField = () => screen.getByRole("spinbutton");
const press = (name: RegExp) => () => fireEvent.click(screen.getByRole("button", { name }));

const CASES: { name: string; view: (commit: Commit) => ReactElement; act: () => void; commit: unknown }[] = [
  { name: "Transport Bar arrow key", view: transport, act: key("ArrowRight"), commit: 11 },
  { name: "Waveform Scrubber arrow key", view: waveform, act: key("ArrowRight"), commit: 21 },
  { name: "Waveform Scrubber marker", view: waveform, act: press(/drop/i), commit: 40 },
  { name: "XY Pad arrow key", view: pad, act: key("ArrowRight"), commit: { x: 11, y: 10 } },
  { name: "Tap Tempo arrow key", view: tempo, act: () => fireEvent.keyDown(tempoField(), { key: "ArrowUp" }), commit: 97 },
  {
    name: "Tap Tempo typed tempo",
    view: tempo,
    act: () => {
      fireEvent.input(tempoField(), { target: { value: "140" } });
      fireEvent.keyDown(tempoField(), { key: "Enter" });
    },
    commit: 140,
  },
  { name: "Tap Tempo double", view: tempo, act: press(/double/i), commit: 192 },
  { name: "EQ Curve arrow key", view: eq, act: key("ArrowUp"), commit: band({ gain: -3.5 }) },
  { name: "EQ Curve band type", view: eq, act: press(/low shelf/i), commit: band({ type: "lowShelf" }) },
  { name: "EQ Curve bypass", view: eq, act: press(/bypass/i), commit: band({ bypass: true }) },
];

/** The app keeps its own value here, without canceling the change. */
const none = () => false;
const LEFT_OUT: { name: string; view: (commit: Commit) => ReactElement; act: () => void; kept: number }[] = [
  {
    name: "Knob key",
    view: (commit) => <Held start={20} takes={none}>{(value, set) => <Knob label="Turn" value={value} onValueChange={set} onValueCommit={commit} />}</Held>,
    act: key("End"),
    kept: 20,
  },
  {
    name: "Channel Fader key",
    view: (commit) => <Held start={-10} takes={none}>{(value, set) => <ChannelFader name="Drums" level={value} onLevelChange={set} onLevelCommit={commit} />}</Held>,
    act: key("End"),
    kept: -10,
  },
  { name: "Transport Bar skip", view: (commit) => transport(commit, none), act: press(/forward|next/i), kept: 10 },
  { name: "Transport Bar stop", view: (commit) => transport(commit, none), act: press(/stop/i), kept: 10 },
];

/** Presses at one point, then moves and lets go before the browser draws another frame. */
function flick(el: HTMLElement, from: [number, number], to: [number, number], end: "release" | "escape" = "release") {
  const at = ([clientX, clientY]: [number, number]) => ({ button: 0, pointerId: 1, isPrimary: true, clientX, clientY });
  fireEvent.pointerDown(el, at(from));
  fireEvent.pointerMove(el, at(to));
  if (end === "release") fireEvent.pointerUp(el, at(to));
  else fireEvent.keyDown(document.body, { key: "Escape" });
}

describe("a commit when the app holds the value", () => {
  for (const { name, view, act, commit } of CASES) {
    test(`${name}: carries the value after the change`, () => {
      const commits: unknown[] = [];
      render(view((value) => commits.push(value)));
      act();
      expect(commits).toEqual([commit]);
    });
  }

  for (const { name, view, act, kept } of LEFT_OUT) {
    test(`${name}: a change the app leaves out is not committed`, () => {
      const commits: unknown[] = [];
      render(view((value) => commits.push(value)));
      act();
      expect(commits).toEqual([kept]);
    });
  }

  test("a quick release carries the last move of the drag", () => {
    const commits: unknown[] = [];
    render(
      <>
        <Held start={20}>{(value, set) => <Knob label="Turn" value={value} onValueChange={set} onValueCommit={(next) => commits.push(next)} />}</Held>
        <Held start={-10}>{(value, set) => <ChannelFader name="Drums" level={value} onLevelChange={set} onLevelCommit={(next) => commits.push(next)} />}</Held>
      </>,
    );
    const [knob, cap] = screen.getAllByRole("slider") as [HTMLElement, HTMLElement];
    flick(knob, [10, 100], [10, 60]);
    flick(cap, [10, 100], [10, 60]);
    expect(commits).toEqual([Number(knob.getAttribute("aria-valuenow")), Number(cap.getAttribute("aria-valuenow"))]);
    expect(commits[0]).toBe(40);
    expect(commits[1]).not.toBe(-10);
  });

  test("Escape carries the value the drag started from", () => {
    const commits: unknown[] = [];
    render(transport((value) => commits.push(value)));
    slider().getBoundingClientRect = () => new DOMRect(0, 0, 60, 20);
    flick(slider(), [30, 5], [45, 5], "escape");
    expect(commits).toEqual([10]);
  });

  test("a move the app leaves out is not committed", () => {
    const commits: unknown[] = [];
    render(transport((value) => commits.push(value), (next) => next <= 30));
    slider().getBoundingClientRect = () => new DOMRect(0, 0, 60, 20);
    flick(slider(), [30, 5], [45, 5]);
    expect(commits).toEqual([30]);
  });
});
