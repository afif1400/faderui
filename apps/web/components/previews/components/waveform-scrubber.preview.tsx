"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { peaksFromAudioBuffer, type WaveformMarker, type WaveformRange, WaveformScrubber } from "@/components/ui/waveform-scrubber";
import { getAudioContext, playerGain, retainAudioContext } from "@/lib/audio-context";
import { playNoiseBurst, playTone, type SynthContext } from "@/lib/sounds/engine";

const TEMPO = 112;
const BEAT = 60 / TEMPO;
const BAR = BEAT * 4;
const BARS = 16;
const DURATION = BAR * BARS;
const RATE = 44100;

const MARKERS: WaveformMarker[] = [
  { id: "intro", time: 0, label: "Intro" },
  { id: "verse", time: BAR * 4, label: "Verse" },
  { id: "chorus", time: BAR * 8, label: "Chorus" },
  { id: "outro", time: BAR * 12, label: "Outro" },
];

// A minor line for the bass and the stabs, one note a bar.
const ROOTS = [55, 55, 43.65, 49];

/**
 * Writes a 16-bar arrangement with the library's synth engine into an
 * offline context: hats alone, then kick and bass, a full chorus with claps
 * and stabs, and an outro that thins out. No audio file is fetched.
 */
async function renderClip(): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === "undefined") return null;
  const ctx = new OfflineAudioContext(1, Math.ceil(DURATION * RATE), RATE);
  const output = ctx.createGain();
  output.gain.value = 0.55;
  output.connect(ctx.destination);
  const at = (time: number, volume = 1): SynthContext => ({ ctx: ctx as unknown as AudioContext, output, now: time, volume, pitch: 1 });
  for (let bar = 0; bar < BARS; bar++) {
    const section = Math.floor(bar / 4);
    const root = ROOTS[bar % 4];
    const fade = section === 3 ? 1 - (bar - 12) / 4 : 1;
    for (let sixteenth = 0; sixteenth < 16; sixteenth++) {
      const time = bar * BAR + (sixteenth * BEAT) / 4;
      if (sixteenth % 2 === 0) playNoiseBurst(at(time, (sixteenth % 4 === 2 ? 0.8 : 0.45) * fade), { frequency: 8200, filterType: "highpass", q: 0.7, decay: 0.04, gain: 0.3 });
      if (section >= 1 && (sixteenth === 0 || sixteenth === 8 || sixteenth === 10)) {
        playTone(at(time, fade), { type: "sine", frequency: 150, endFrequency: 44, attack: 0.002, decay: 0.32, gain: 0.95 });
      }
      if (section >= 1 && section <= 2 && sixteenth % 4 === 3) {
        playTone(at(time, 0.8), { type: "triangle", frequency: root, attack: 0.004, decay: 0.24, gain: 0.7, lowpass: 420 });
      }
      if (section === 2 && (sixteenth === 4 || sixteenth === 12)) {
        for (const delay of [0, 0.011, 0.022]) playNoiseBurst(at(time), { frequency: 1250, q: 1.1, delay, decay: 0.05, gain: 0.34 });
      }
      if (section === 2 && (sixteenth === 0 || sixteenth === 6)) {
        for (const ratio of [4, 4.76, 6]) playTone(at(time, 0.5), { type: "sawtooth", frequency: root * ratio, attack: 0.006, decay: 0.3, gain: 0.16, lowpass: 2200 });
      }
    }
    // A pad under every bar gives the sections their body: quiet, fuller, full, then fading.
    const pad = [0.55, 0.75, 1, 0.8 * fade][section];
    for (const ratio of [2, 3, 4.76]) {
      playTone(at(bar * BAR, pad), { type: "triangle", frequency: root * ratio, attack: 0.35, decay: BAR - 0.3, gain: 0.2, lowpass: 1100 });
    }
  }
  return ctx.startRendering();
}

// The clip's own peaks, a digit from 0 to z each, so the waveform is there from
// the first paint. The rendered audio replaces them with finer ones.
const FIRST_PEAKS = Array.from(
  "53456a98756332251111500005000050000500005244699875643225111151000500005000050000" +
  "5246699866643225111150000500005000050000533588a78654322521115000050000q000050000" +
  "v657adbha67543351e72v7100x7g715000050f81x6579bcfa77543262h71y7100v7j715000050i71" +
  "x7678cdlb76543361f71v7100v6f715000050d61v747aadm986543252h61v7200x7i615000050f61" +
  "v888cfgih99753362f81w7100w7f715000050h61z769dggpc89653362j72x6110v7f715000050g61" +
  "w87abffgca8553363e52u7200v7h715000050i81u86aedjuba8653352h62v7200y7g815000050f71" +
  "w7679cdba77543262111y7100w71005000050000o54579a8865432251111o5110n51004000040000" +
  "g4345666543322231111g4100g410020000200008212333332221111110082100821001000010000",
  (digit) => Number.parseInt(digit, 36) / 35,
);

/** Plays the clip from the demo's own clock; the scrubber shows and seeks it. */
export function WaveformScrubberPreview() {
  const [peaks, setPeaks] = useState<number[]>(FIRST_PEAKS);
  const [position, setPosition] = useState(BAR * 8);
  const [range, setRange] = useState<WaveformRange | null>({ start: BAR * 8, end: BAR * 12 });
  const [playing, setPlaying] = useState(false);
  const clip = useRef<AudioBuffer | null>(null);
  const live = useRef({ position, range, scrubbing: false });
  live.current.position = position;
  live.current.range = range;
  const [restart, setRestart] = useState(0);
  const settle = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  useEffect(() => {
    let alive = true;
    renderClip()
      .then((buffer) => {
        if (!alive || !buffer) return;
        clip.current = buffer;
        setPeaks(peaksFromAudioBuffer(buffer, 4096));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Plays only after a press: the AudioContext starts inside the click. With
  // site sound off, the playhead still runs on the page clock.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a seek or a new selection restarts the source.
  useEffect(() => {
    if (!playing) return;
    const release = retainAudioContext();
    const ctx = getAudioContext();
    const now = () => (ctx ? ctx.currentTime : performance.now() / 1000);
    const loop = live.current.range;
    const at0 = live.current.position >= DURATION - 0.05 ? 0 : live.current.position;
    // With a selection, play starts inside it, so the loop is what is heard.
    const from = loop && (at0 < loop.start || at0 >= loop.end) ? loop.start : at0;
    let source: AudioBufferSourceNode | null = null;
    if (ctx && clip.current) {
      source = ctx.createBufferSource();
      source.buffer = clip.current;
      if (loop) {
        source.loop = true;
        source.loopStart = loop.start;
        source.loopEnd = loop.end;
      }
      source.connect(playerGain(ctx, "fader-waveform-demo", 0.8));
      source.start(0, from);
    }
    const started = now();
    let frame = 0;
    const tick = () => {
      if (!live.current.scrubbing) {
        let at = from + (now() - started);
        // The selection loops, as the source does.
        if (loop && at >= loop.end) at = loop.start + ((at - loop.end) % (loop.end - loop.start));
        if (at >= DURATION) {
          setPosition(DURATION);
          setPlaying(false);
          return;
        }
        setPosition(at);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      try {
        source?.stop();
      } catch {
        // A source that never started has nothing to stop.
      }
      source?.disconnect();
      release();
    };
  }, [playing, restart]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-5">
      <WaveformScrubber
        label="Night drive, demo mix"
        peaks={peaks}
        duration={DURATION}
        position={position}
        onPositionChange={(next, details) => {
          live.current.scrubbing = details.reason === "drag" || details.reason === "track-press";
          setPosition(next);
        }}
        onPositionCommit={() => {
          live.current.scrubbing = false;
          setRestart((n) => n + 1);
        }}
        range={range}
        onRangeChange={(next) => {
          setRange(next);
          // A drag sends a range a frame; the source restarts once it rests.
          window.clearTimeout(settle.current);
          settle.current = window.setTimeout(() => setRestart((n) => n + 1), 120);
        }}
        selectable
        markers={MARKERS}
        sound
      />
      <Button variant="outline" onClick={() => setPlaying((on) => !on)}>
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        {playing ? "Pause" : range ? "Play the selection" : "Play"}
      </Button>
    </div>
  );
}
