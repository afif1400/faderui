"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { type EqBand, EqCurve, eqBiquad } from "@/components/ui/eq-curve";
import { getAudioContext, playerGain, retainAudioContext } from "@/lib/audio-context";
import { playNoiseBurst, playTone, type SynthContext } from "@/lib/sounds/engine";

const TEMPO = 98;
const BEAT = 60 / TEMPO;
const BAR = BEAT * 4;
const BARS = 4;
const RATE = 44100;
const ROOTS = [49, 41.2, 55, 46.25];

const START: EqBand[] = [
  { id: "low", type: "lowCut", frequency: 32, gain: 0, q: 0.71 },
  { id: "body", type: "lowShelf", frequency: 140, gain: 3, q: 0.71 },
  { id: "mud", type: "bell", frequency: 420, gain: -4.5, q: 1.6 },
  { id: "presence", type: "bell", frequency: 2600, gain: 2.5, q: 1.1 },
  { id: "air", type: "highShelf", frequency: 9000, gain: 4, q: 0.71 },
];

/**
 * Writes a four-bar loop with the library's synth engine into an offline
 * context: a kick and a sub bass for the lows, chords for the middle, and
 * hats and a shaker for the top, so every band has something to move.
 */
async function renderLoop(): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === "undefined") return null;
  const ctx = new OfflineAudioContext(1, Math.ceil(BAR * BARS * RATE), RATE);
  const output = ctx.createGain();
  output.gain.value = 0.5;
  output.connect(ctx.destination);
  const at = (time: number, volume = 1): SynthContext => ({ ctx: ctx as unknown as AudioContext, output, now: time, volume, pitch: 1 });
  for (let bar = 0; bar < BARS; bar++) {
    const root = ROOTS[bar];
    for (let sixteenth = 0; sixteenth < 16; sixteenth++) {
      const time = bar * BAR + (sixteenth * BEAT) / 4;
      playNoiseBurst(at(time, sixteenth % 2 === 0 ? 0.7 : 0.35), { frequency: 9800, filterType: "highpass", q: 0.7, decay: 0.035, gain: 0.3 });
      if (sixteenth === 0 || sixteenth === 7 || sixteenth === 10) {
        playTone(at(time), { type: "sine", frequency: 140, endFrequency: 42, attack: 0.002, decay: 0.36, gain: 0.95 });
      }
      if (sixteenth === 4 || sixteenth === 12) {
        playNoiseBurst(at(time, 0.9), { frequency: 1800, q: 0.8, decay: 0.12, gain: 0.32 });
        playTone(at(time, 0.6), { type: "triangle", frequency: 196, endFrequency: 150, attack: 0.001, decay: 0.08, gain: 0.5 });
      }
      if (sixteenth % 4 === 2 || sixteenth === 15) {
        playTone(at(time, 0.85), { type: "sawtooth", frequency: root, attack: 0.004, decay: 0.2, gain: 0.5, lowpass: 380 });
      }
    }
    for (const ratio of [4, 4.76, 6, 7.13]) {
      playTone(at(bar * BAR, 0.6), { type: "sawtooth", frequency: root * ratio, attack: 0.08, decay: BAR - 0.1, gain: 0.07, lowpass: 3600 });
    }
  }
  return ctx.startRendering();
}

type Stage = { input: GainNode; output: GainNode; filter: IIRFilterNode; fade: GainNode; key: string; timer?: number };

const FLAT: [number, number, number, number, number] = [1, 0, 0, 0, 0];
const FADE = 0.02;

/**
 * One band of the demo's filter chain. It uses an IIR filter from the same
 * coefficients the curve is drawn from, so what is heard is what is drawn.
 * An IIR filter cannot change once made, so a new one fades in over the old.
 */
function setStage(ctx: AudioContext, stage: Stage, band: EqBand) {
  const c = band.bypass ? FLAT : eqBiquad(band, ctx.sampleRate);
  const key = c.join(",");
  if (key === stage.key) return;
  stage.key = key;
  const filter = ctx.createIIRFilter([c[0], c[1], c[2]], [1, c[3], c[4]]);
  const fade = ctx.createGain();
  const now = ctx.currentTime;
  fade.gain.setValueAtTime(0, now);
  fade.gain.linearRampToValueAtTime(1, now + FADE);
  stage.input.connect(filter).connect(fade).connect(stage.output);
  const old = { filter: stage.filter, fade: stage.fade };
  old.fade.gain.cancelScheduledValues(now);
  old.fade.gain.setValueAtTime(old.fade.gain.value, now);
  old.fade.gain.linearRampToValueAtTime(0, now + FADE);
  window.setTimeout(() => {
    old.filter.disconnect();
    old.fade.disconnect();
  }, FADE * 1000 + 60);
  stage.filter = filter;
  stage.fade = fade;
}

export function EqCurvePreview() {
  const [bands, setBands] = useState<EqBand[]>(START);
  const [playing, setPlaying] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [rate, setRate] = useState(48000);
  const loop = useRef<AudioBuffer | null>(null);
  const chain = useRef<{ ctx: AudioContext; stages: Stage[] } | null>(null);
  const live = useRef(bands);
  live.current = bands;

  useEffect(() => {
    let alive = true;
    renderLoop()
      .then((buffer) => {
        if (alive) loop.current = buffer;
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Plays only after a press: the AudioContext starts inside the click.
  useEffect(() => {
    if (!playing) return;
    const release = retainAudioContext();
    const ctx = getAudioContext();
    if (!ctx || !loop.current) {
      setPlaying(false);
      release();
      return;
    }
    setRate(ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = loop.current;
    source.loop = true;
    const meter = ctx.createAnalyser();
    meter.fftSize = 8192;
    meter.smoothingTimeConstant = 0.82;
    meter.minDecibels = -100;
    meter.maxDecibels = -20;
    let head: AudioNode = source;
    const stages = live.current.map((band) => {
      const input = ctx.createGain();
      const output = ctx.createGain();
      const filter = ctx.createIIRFilter([1, 0, 0], [1, 0, 0]);
      const fade = ctx.createGain();
      input.connect(filter).connect(fade).connect(output);
      const stage: Stage = { input, output, filter, fade, key: FLAT.join(",") };
      head.connect(input);
      head = output;
      setStage(ctx, stage, band);
      return stage;
    });
    head.connect(meter);
    meter.connect(playerGain(ctx, "fader-eq-demo", 0.8));
    source.start();
    chain.current = { ctx, stages };
    setAnalyser(meter);
    return () => {
      chain.current = null;
      setAnalyser(null);
      try {
        source.stop();
      } catch {
        // A source that never started has nothing to stop.
      }
      source.disconnect();
      meter.disconnect();
      for (const stage of stages) {
        stage.input.disconnect();
        stage.output.disconnect();
      }
      release();
    };
  }, [playing]);

  // A drag sends a change a frame; each band's filter follows on the audio clock.
  useEffect(() => {
    const current = chain.current;
    if (!current) return;
    bands.forEach((band, i) => {
      const stage = current.stages[i];
      if (stage) setStage(current.ctx, stage, band);
    });
  }, [bands]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-5">
      <EqCurve label="Drum bus" value={bands} onValueChange={setBands} analyser={analyser} sampleRate={rate} sound />
      <Button variant="outline" onClick={() => setPlaying((on) => !on)}>
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        {playing ? "Pause" : "Play the loop"}
      </Button>
    </div>
  );
}
