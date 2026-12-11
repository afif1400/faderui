import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { retainAudioContext } from "@/lib/audio-context";
import { SoundProvider, useSound } from "@/lib/sound";
import {
  clickSound,
  confirmSound,
  detentSound,
  dismissSound,
  dropSound,
  errorSound,
  keyPressSound,
  keyReleaseSound,
  latchSound,
  notchSound,
  notifySound,
  pickUpSound,
  popInSound,
  popOutSound,
  rimTapSound,
  type Sound,
  sharpClickSound,
  slideInSound,
  snapSound,
  softTapSound,
  stepDownSound,
  stepUpSound,
  successChimeSound,
  tickSound,
  toggleOffSound,
  toggleOnSound,
  unlockSound,
  warningSound,
  whooshSound,
} from "@/lib/sounds";

afterEach(cleanup);

const ALL_PRESETS: readonly [string, Sound][] = [
  ["click", clickSound],
  ["tick", tickSound],
  ["snap", snapSound],
  ["confirm", confirmSound],
  ["error", errorSound],
  ["soft-tap", softTapSound],
  ["sharp-click", sharpClickSound],
  ["key-press", keyPressSound],
  ["key-release", keyReleaseSound],
  ["rim-tap", rimTapSound],
  ["detent", detentSound],
  ["notch", notchSound],
  ["step-up", stepUpSound],
  ["step-down", stepDownSound],
  ["toggle-on", toggleOnSound],
  ["toggle-off", toggleOffSound],
  ["latch", latchSound],
  ["unlock", unlockSound],
  ["success-chime", successChimeSound],
  ["warning", warningSound],
  ["notify", notifySound],
  ["dismiss", dismissSound],
  ["pop-in", popInSound],
  ["pop-out", popOutSound],
  ["slide-in", slideInSound],
  ["whoosh", whooshSound],
  ["pick-up", pickUpSound],
  ["drop", dropSound],
];

type RecordedCall = {
  kind: "oscillator" | "bufferSource" | "filter" | "gain";
  frequency?: number;
  gain?: number;
  startedAt?: number;
  stoppedAt?: number;
};

function installMockAudioContext() {
  const calls: RecordedCall[] = [];
  let instances = 0;
  let closed = 0;

  const makeParam = (onSet?: (value: number) => void) => ({
    value: 1,
    setValueAtTime(v: number) {
      this.value = v;
      onSet?.(v);
    },
    linearRampToValueAtTime(v: number) {
      this.value = v;
      onSet?.(v);
    },
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
    },
  });

  class FakeAudioContext {
    state = "running";
    currentTime = 1;
    sampleRate = 44100;
    destination = {};

    constructor() {
      instances++;
    }

    resume() {
      this.state = "running";
      return Promise.resolve();
    }

    close() {
      closed++;
      this.state = "closed";
      return Promise.resolve();
    }

    createGain() {
      const record: RecordedCall = { kind: "gain" };
      const node = {
        context: this,
        gain: makeParam((v) => {
          record.gain = v;
        }),
        connect() {
          calls.push(record);
        },
      };
      return node;
    }

    createOscillator() {
      const record: RecordedCall = { kind: "oscillator" };
      return {
        type: "sine",
        frequency: makeParam((v) => {
          if (record.frequency === undefined) record.frequency = v;
        }),
        connect() {
          calls.push(record);
        },
        start(when = 0) {
          record.startedAt = when;
        },
        stop(when = 0) {
          record.stoppedAt = when;
        },
      };
    }

    createBiquadFilter() {
      const record: RecordedCall = { kind: "filter" };
      return {
        type: "bandpass",
        frequency: makeParam((v) => {
          record.frequency = v;
        }),
        Q: makeParam(),
        connect() {
          calls.push(record);
        },
      };
    }

    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length);
      return {
        getChannelData() {
          return data;
        },
      };
    }

    createBufferSource() {
      const record: RecordedCall = { kind: "bufferSource" };
      return {
        buffer: null,
        connect() {
          calls.push(record);
        },
        start(when = 0) {
          record.startedAt = when;
        },
        stop(when = 0) {
          record.stoppedAt = when;
        },
      };
    }
  }

  const prev = (window as unknown as { AudioContext?: unknown }).AudioContext;
  (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;

  return {
    calls,
    getInstances: () => instances,
    getClosed: () => closed,
    restore() {
      (window as unknown as { AudioContext?: unknown }).AudioContext = prev;
    },
  };
}

describe("Web Audio sound engine and presets", () => {
  test("all 28 presets synthesize valid Web Audio graphs and obey pitch and volume scaling", () => {
    expect(ALL_PRESETS).toHaveLength(28);
    const mock = installMockAudioContext();
    const release = retainAudioContext();
    try {
      for (const [_slug, preset] of ALL_PRESETS) {
        // Warm up cached per-preset channel gain node on first play.
        const warmStart = mock.calls.length;
        preset.play({ volume: 0.75, pitch: 1 });
        const warmCalls = mock.calls.slice(warmStart);

        const sources = warmCalls.filter((c) => c.kind === "oscillator" || c.kind === "bufferSource");
        expect(sources.length).toBeGreaterThan(0);
        for (const source of sources) {
          expect(source.startedAt).toBeDefined();
          expect(source.stoppedAt).toBeDefined();
          expect(source.stoppedAt ?? 0).toBeGreaterThan(source.startedAt ?? 0);
        }

        // Compare base vs scaled playback for pitch and volume proportionality.
        const baseStart = mock.calls.length;
        preset.play({ volume: 0.5, pitch: 1 });
        const baseCalls = mock.calls.slice(baseStart);
        const baseOsc = baseCalls.find((c) => c.kind === "oscillator");
        const baseEnvGain = baseCalls.find((c) => c.kind === "gain" && typeof c.gain === "number");

        const scaledStart = mock.calls.length;
        preset.play({ volume: 1, pitch: 2 });
        const scaledCalls = mock.calls.slice(scaledStart);
        const scaledOsc = scaledCalls.find((c) => c.kind === "oscillator");
        const scaledEnvGain = scaledCalls.find((c) => c.kind === "gain" && typeof c.gain === "number");

        expect(baseOsc?.frequency).toBeDefined();
        expect(scaledOsc?.frequency).toBeCloseTo((baseOsc?.frequency ?? 0) * 2, 2);
        expect(baseEnvGain?.gain).toBeDefined();
        expect(scaledEnvGain?.gain).toBeCloseTo((baseEnvGain?.gain ?? 0) * 2, 2);
      }

      // All 28 presets reuse the same shared AudioContext instance.
      expect(mock.getInstances()).toBe(1);
    } finally {
      release();
      mock.restore();
    }
    expect(mock.getClosed()).toBe(1);
  });

  test("volume 0 and SoundProvider enabled={false} mute playback completely across all 28 presets", () => {
    const mock = installMockAudioContext();
    try {
      const beforeZero = mock.calls.length;
      for (const [_slug, preset] of ALL_PRESETS) {
        preset.play({ volume: 0 });
      }
      expect(mock.calls.length).toBe(beforeZero);

      function Harness() {
        const playClick = useSound(clickSound);
        const playWhoosh = useSound(whooshSound);
        return (
          <div>
            <button type="button" onClick={() => playClick()}>
              Trigger click
            </button>
            <button type="button" onClick={() => playWhoosh()}>
              Trigger whoosh
            </button>
          </div>
        );
      }

      const { getByRole, rerender } = render(
        <SoundProvider enabled={false}>
          <Harness />
        </SoundProvider>,
      );

      const beforeMuted = mock.calls.length;
      fireEvent.click(getByRole("button", { name: "Trigger click" }));
      fireEvent.click(getByRole("button", { name: "Trigger whoosh" }));
      for (const [_slug, preset] of ALL_PRESETS) {
        preset.play();
      }
      expect(mock.calls.length).toBe(beforeMuted);

      rerender(
        <SoundProvider enabled volume={0.6}>
          <Harness />
        </SoundProvider>,
      );
      fireEvent.click(getByRole("button", { name: "Trigger click" }));
      fireEvent.click(getByRole("button", { name: "Trigger whoosh" }));
      expect(mock.calls.length).toBeGreaterThan(beforeMuted);
    } finally {
      cleanup();
      mock.restore();
    }
  });

  test("is SSR-safe when rendering on the server and when AudioContext is unavailable", () => {
    function SsrDemo() {
      const playClick = useSound(clickSound);
      const playDrop = useSound(dropSound);
      return (
        <div>
          <button type="button" onClick={() => playClick()}>
            Play click
          </button>
          <button type="button" onClick={() => playDrop()}>
            Play drop
          </button>
        </div>
      );
    }

    const html = renderToStaticMarkup(
      <SoundProvider enabled volume={0.8}>
        <SsrDemo />
      </SoundProvider>,
    );
    expect(html).toContain("Play click");
    expect(html).toContain("Play drop");

    const prev = (window as unknown as { AudioContext?: unknown }).AudioContext;
    const prevWebkit = (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext;
    try {
      (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
      (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext = undefined;
      expect(() => {
        for (const [_slug, preset] of ALL_PRESETS) {
          preset.play();
        }
      }).not.toThrow();
    } finally {
      (window as unknown as { AudioContext?: unknown }).AudioContext = prev;
      (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext = prevWebkit;
    }
  });
});
