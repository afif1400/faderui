"use client";

import { useEffect, useRef, useState } from "react";
import { ChannelFader, ChannelFaderGroup } from "@/components/ui/channel-fader";

const CHANNELS = [
  { name: "Kick", level: -4 },
  { name: "Snare", level: -7.5 },
  { name: "Bass", level: -3 },
  { name: "Keys", level: -12 },
  { name: "Vocal", level: 0 },
];

/** A loose groove at 112 bpm, so each meter moves like its instrument. */
function signal(name: string, t: number) {
  const beat = (t * 112) / 60;
  const phase = beat % 1;
  switch (name) {
    case "Kick":
      return 0.95 * Math.exp(-phase * 9);
    case "Snare":
      return Math.floor(beat) % 2 === 1 ? 0.8 * Math.exp(-phase * 7) : 0.02;
    case "Bass":
      return 0.55 + 0.2 * Math.sin(beat * Math.PI) * Math.exp(-phase * 2);
    case "Keys":
      return 0.35 + 0.15 * Math.sin(t * 1.3);
    default:
      // Phrases of two bars with a breath between them.
      return beat % 8 < 6 ? 0.5 + 0.25 * Math.abs(Math.sin(t * 7.1) * Math.sin(t * 2.3)) : 0.01;
  }
}

export function ChannelFaderPreview() {
  const mix = useRef(
    Object.fromEntries(CHANNELS.map((c) => [c.name, { level: c.level, muted: false, soloed: false }])),
  );
  const [meters, setMeters] = useState<Record<string, number>>({});
  const [onScreen, setOnScreen] = useState(false);
  const deskRef = useRef<HTMLDivElement>(null);

  // The meters run only while the desk is on screen.
  useEffect(() => {
    const el = deskRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(Boolean(entry?.isIntersecting)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!onScreen) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const strips = Object.entries(mix.current);
      const anySolo = strips.some(([, s]) => s.soloed);
      setMeters(
        Object.fromEntries(
          strips.map(([name, s]) => {
            const audible = !s.muted && (!anySolo || s.soloed);
            const gain = s.level <= -60 ? 0 : 10 ** (s.level / 20);
            return [name, audible ? signal(name, t) * gain : 0];
          }),
        ),
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onScreen]);

  return (
    <ChannelFaderGroup ref={deskRef} aria-label="Drum and band mix">
      {CHANNELS.map((channel) => {
        const strip = mix.current[channel.name] as { level: number; muted: boolean; soloed: boolean };
        return (
          <ChannelFader
            key={channel.name}
            name={channel.name}
            defaultLevel={channel.level}
            meter={meters[channel.name] ?? 0}
            onLevelChange={(level) => {
              strip.level = level;
            }}
            onMutedChange={(muted) => {
              strip.muted = muted;
            }}
            onSoloedChange={(soloed) => {
              strip.soloed = soloed;
            }}
            sound
          />
        );
      })}
    </ChannelFaderGroup>
  );
}
