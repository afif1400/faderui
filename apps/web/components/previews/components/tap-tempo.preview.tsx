"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TapTempo } from "@/components/ui/tap-tempo";
import { getAudioContext, playerGain, retainAudioContext } from "@/lib/audio-context";
import { playNoiseBurst, playTone, type SynthContext } from "@/lib/sounds/engine";

/** How far ahead, in seconds, the beat is written to the audio clock. */
const AHEAD = 0.12;

/** One sixteenth of the groove, played with the library's synth engine. */
function playStep(synth: (volume?: number) => SynthContext, step: number) {
  if (step % 2 === 0) playNoiseBurst(synth(step % 4 === 0 ? 0.55 : 0.85), { frequency: 9000, filterType: "highpass", q: 0.7, decay: 0.03, gain: 0.28 });
  if (step === 0 || step === 6 || step === 10) playTone(synth(), { type: "sine", frequency: 150, endFrequency: 45, attack: 0.002, decay: 0.3, gain: 0.95 });
  if (step === 4 || step === 12) {
    for (const delay of [0, 0.01, 0.021]) playNoiseBurst(synth(0.9), { frequency: 1300, q: 1.1, delay, decay: 0.05, gain: 0.36 });
  }
  if (step === 14) playNoiseBurst(synth(0.4), { frequency: 6500, filterType: "highpass", q: 0.7, decay: 0.12, gain: 0.25 });
}

export function TapTempoPreview() {
  const [bpm, setBpm] = useState(96);
  const [playing, setPlaying] = useState(false);
  const live = useRef({ bpm, lock: null as null | { time: number; beat: number } });
  live.current.bpm = bpm;

  // Plays only after a press: the AudioContext starts inside the click.
  useEffect(() => {
    if (!playing) return;
    const release = retainAudioContext();
    const ctx = getAudioContext();
    if (!ctx) {
      release();
      setPlaying(false);
      return;
    }
    const output = playerGain(ctx, "fader-tap-tempo-demo", 0.75);
    let next = ctx.currentTime + 0.06;
    let step = 0;
    const schedule = () => {
      // A tap pulls the groove onto it: the next beat falls a beat after the tap.
      const lock = live.current.lock;
      if (lock) {
        live.current.lock = null;
        const beat = 60 / live.current.bpm;
        let at = lock.time + beat;
        let count = lock.beat + 1;
        while (at < ctx.currentTime) {
          at += beat;
          count += 1;
        }
        next = at;
        step = (count % 4) * 4;
      }
      while (next < ctx.currentTime + AHEAD) {
        const when = next;
        playStep((volume = 1) => ({ ctx, output, now: when, volume, pitch: 1 }), step);
        next += 60 / live.current.bpm / 4;
        step = (step + 1) % 16;
      }
    };
    schedule();
    const timer = window.setInterval(schedule, 25);
    return () => {
      window.clearInterval(timer);
      release();
    };
  }, [playing]);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <TapTempo
        label="Session tempo"
        bpm={bpm}
        onBpmChange={setBpm}
        onTap={(time, beat) => {
          const ctx = getAudioContext();
          if (!playing || !ctx || beat < 1) return;
          // The tap's moment on the audio clock, from how long ago it was on the page clock.
          live.current.lock = { time: ctx.currentTime - (performance.now() - time) / 1000, beat };
        }}
        sound
      />
      <Button variant="outline" onClick={() => setPlaying((on) => !on)}>
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        {playing ? "Pause" : "Play the beat"}
      </Button>
    </div>
  );
}
