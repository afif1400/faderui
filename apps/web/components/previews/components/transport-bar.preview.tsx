"use client";

import { useEffect, useRef, useState } from "react";
import { TransportBar, type TransportLoopRange } from "@/components/ui/transport-bar";

const TEMPO = 120;
const BAR = (60 / TEMPO) * 4;
const DURATION = BAR * 16;

/** The demo's own clock: the bar asks, and this loop moves the playhead. */
export function TransportBarPreview() {
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [looping, setLooping] = useState(true);
  const [loopRange, setLoopRange] = useState<TransportLoopRange>({ start: BAR * 4, end: BAR * 8 });
  const [position, setPosition] = useState(BAR * 4);
  const live = useRef({ position, looping, loopRange });
  live.current = { position, looping, loopRange };

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const { position: at, looping: loop, loopRange: range } = live.current;
      let next = at + (now - last) / 1000;
      last = now;
      if (loop && at < range.end && next >= range.end) next = range.start + (next - range.end);
      if (next >= DURATION) {
        setPosition(DURATION);
        setPlaying(false);
        setRecording(false);
        return;
      }
      setPosition(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return (
    <TransportBar
      label="Session"
      duration={DURATION}
      tempo={TEMPO}
      position={position}
      onPositionChange={setPosition}
      playing={playing}
      onPlayingChange={setPlaying}
      recording={recording}
      onRecordingChange={setRecording}
      looping={looping}
      onLoopingChange={setLooping}
      loopRange={loopRange}
      onLoopRangeChange={setLoopRange}
      defaultDisplay="bars"
      sound
    />
  );
}
