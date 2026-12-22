"use client";

import { useEffect, useRef, useState } from "react";
import { JogWheel } from "@/components/ui/jog-wheel";

const FPS = 24;
const LENGTH = FPS * 12;
const SPEEDS = [0.25, 0.5, 1, 2, 4];

const pad = (n: number) => String(n).padStart(2, "0");
/** Seconds and frames, as an editor's timecode shows them. */
const timecode = (frame: number) => `${pad(Math.floor(frame / FPS / 60))}:${pad(Math.floor(frame / FPS) % 60)}:${pad(frame % FPS)}`;

/** Where the ball is on a frame: a bounce that loses a little height each time. */
function ballAt(frame: number) {
  const t = frame / FPS;
  const bounce = 1.1;
  const n = Math.floor(t / bounce);
  const phase = (t % bounce) / bounce;
  const height = 0.85 ** n * 4 * phase * (1 - phase);
  return { x: ((t * 0.08) % 1) * 100, y: height };
}

export function JogWheelPreview() {
  const [frame, setFrame] = useState(FPS * 3 + 7);
  const [level, setLevel] = useState(0);
  const live = useRef(frame);
  live.current = frame;

  // The shuttle plays at its speed on the demo's own clock, forward or back.
  useEffect(() => {
    if (level === 0) return;
    const speed = Math.sign(level) * SPEEDS[Math.abs(level) - 1];
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const tick = (now: number) => {
      carry += ((now - last) / 1000) * FPS * speed;
      last = now;
      const whole = Math.trunc(carry);
      if (whole !== 0) {
        carry -= whole;
        setFrame((at) => Math.min(LENGTH, Math.max(0, at + whole)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level]);

  const ball = ballAt(frame);

  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-x-10 gap-y-6">
      <figure className="relative aspect-video w-full max-w-80 overflow-hidden rounded-xl border border-border bg-surface-2 shadow-xs">
        <span aria-hidden="true" className="absolute inset-x-0 bottom-[18%] h-px bg-foreground/20" />
        <span
          aria-hidden="true"
          className="absolute bottom-[18%] size-5 rounded-full bg-fader-accent shadow-md"
          style={{ left: `${8 + ball.x * 0.84}%`, transform: `translate(-50%, ${-ball.y * 110}px)` }}
        />
        <figcaption className="absolute top-2 left-2 rounded-full bg-background/85 px-2 py-0.5 font-mono text-xs tabular-nums text-foreground">
          {timecode(frame)}
        </figcaption>
        <span className="absolute top-2 right-2 rounded-full bg-background/85 px-2 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
          {frame} / {LENGTH}
        </span>
      </figure>
      <JogWheel
        label="Frame"
        value={frame}
        onValueChange={(next, details) => {
          // The clip has ends even though the wheel does not: a step stops at
          // them, and a step from an end outward is refused.
          const at = Math.min(LENGTH, Math.max(0, next));
          if (at === frame) details.cancel();
          else setFrame(at);
        }}
        detents={24}
        largeStep={FPS}
        shuttle
        shuttleLevel={level}
        shuttleSpeeds={SPEEDS}
        onShuttleChange={setLevel}
        formatValue={timecode}
        sound
      />
    </div>
  );
}
