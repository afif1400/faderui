"use client";

import { Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { StepSequencer, type StepSequencerPattern } from "@/components/ui/step-sequencer";
import { getAudioContext, playerGain, retainAudioContext } from "@/lib/audio-context";
import { playNoiseBurst, playTone, type SynthContext } from "@/lib/sounds/engine";

const TEMPO = 118;
const STEP = 60 / TEMPO / 4;
const LOOKAHEAD = 0.12;

const TRACKS = [
  { id: "kick", name: "Kick" },
  { id: "clap", name: "Clap" },
  { id: "hat", name: "Hat" },
  { id: "tom", name: "Tom" },
];

const START: StepSequencerPattern = {
  kick: "X...x...X...x..x",
  clap: "....X.......X...",
  hat: "..x...x...x..Xx.",
  tom: "......x..x....x.",
};

/** Four drum voices built on the library's synth engine, each scheduled at an exact time. */
const VOICES: Record<string, (synth: SynthContext) => void> = {
  kick: (s) => {
    playTone(s, { type: "sine", frequency: 150, endFrequency: 42, attack: 0.002, decay: 0.34, gain: 0.95 });
    playNoiseBurst(s, { frequency: 2400, filterType: "lowpass", decay: 0.012, gain: 0.12 });
  },
  clap: (s) => {
    for (const delay of [0, 0.011, 0.022]) playNoiseBurst(s, { frequency: 1250, q: 1.1, delay, decay: 0.05, gain: 0.32 });
    playNoiseBurst(s, { frequency: 1500, q: 0.9, delay: 0.03, decay: 0.16, gain: 0.26 });
  },
  hat: (s) => playNoiseBurst(s, { frequency: 7800, filterType: "highpass", q: 0.7, decay: 0.045, gain: 0.3 }),
  tom: (s) => playTone(s, { type: "sine", frequency: 210, endFrequency: 132, attack: 0.002, decay: 0.22, gain: 0.55 }),
};

export function StepSequencerPreview() {
  const [pattern, setPattern] = useState(START);
  const [running, setRunning] = useState(false);
  const [playhead, setPlayhead] = useState<number | null>(null);
  const live = useRef(pattern);
  live.current = pattern;

  // Plays only after a press: the AudioContext starts inside the click.
  useEffect(() => {
    if (!running) return;
    const release = retainAudioContext();
    const ctx = getAudioContext();
    // With site sound off the grid still runs, on the page clock.
    const now = () => (ctx ? ctx.currentTime : performance.now() / 1000);
    const queue: { step: number; at: number }[] = [];
    let step = 0;
    let next = now() + 0.06;
    const schedule = () => {
      while (next < now() + LOOKAHEAD) {
        if (ctx) {
          const output = playerGain(ctx, "fader-sequencer-demo", 0.7);
          for (const track of TRACKS) {
            const char = live.current[track.id]?.[step];
            if (char === "x" || char === "X") VOICES[track.id]({ ctx, output, now: next, volume: char === "X" ? 1 : 0.6, pitch: 1 });
          }
        }
        queue.push({ step, at: next });
        step = (step + 1) % 16;
        next += STEP;
      }
    };
    schedule();
    const timer = window.setInterval(schedule, 25);
    let frame = 0;
    const draw = () => {
      let shown: number | null = null;
      while (queue.length && queue[0].at <= now()) shown = queue.shift()?.step ?? shown;
      if (shown !== null) setPlayhead(shown);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      window.clearInterval(timer);
      cancelAnimationFrame(frame);
      setPlayhead(null);
      release();
    };
  }, [running]);

  return (
    <div className="flex w-full max-w-full flex-col items-center gap-5">
      <StepSequencer label="Beat" tracks={TRACKS} value={pattern} onValueChange={setPattern} playhead={playhead} sound />
      <Button variant="outline" onClick={() => setRunning((on) => !on)}>
        {running ? <Square aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        {running ? "Stop" : "Play pattern"}
      </Button>
    </div>
  );
}
