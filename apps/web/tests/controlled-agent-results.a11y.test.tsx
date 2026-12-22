import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { type ReactElement, useState } from "react";
import { type EqBand, EqCurve } from "@/components/ui/eq-curve";
import { JogWheel } from "@/components/ui/jog-wheel";
import { TapTempo } from "@/components/ui/tap-tempo";
import { WaveformScrubber } from "@/components/ui/waveform-scrubber";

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

const CASES: { name: string; view: (keep: boolean) => ReactElement; action: string; args: unknown[]; key: string; after: unknown }[] = [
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
  for (const { name, view, action, args, key, after } of CASES) {
    test(`${name}: the result never carries the old value, and a change the app ignores fails`, async () => {
      const agent = createAgent();
      const entry = () => agent.snapshot().find((item) => item.actions?.includes(action) && !item.offPage) as Record<string, unknown> & { ref: string };

      render(view(false));
      const took = await agent.act({ steps: [{ ref: entry().ref, action, args }] });
      expect(took.ok).toBe(true);
      expect(took.steps[0]?.result).toBeUndefined();
      expect(entry()[key]).toEqual(after);
      cleanup();

      render(view(true));
      const before = entry()[key];
      const kept = await agent.act({ steps: [{ ref: entry().ref, action, args }] });
      expect(kept.ok).toBe(false);
      expect(entry()[key]).toEqual(before);
    });
  }
});
