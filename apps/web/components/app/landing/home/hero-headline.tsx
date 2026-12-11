"use client";

import type { CSSProperties, ReactNode } from "react";
import { SPEED_MAX, SPEED_MIN, useSiteSpeed } from "@/lib/site-speed";

/**
 * The home headline. Its letters follow the fader: slower is wider, faster is
 * narrower (Anybody's width axis; `.hero-headline` in globals.css turns
 * `--stretch` into a width). At normal speed, and under reduced motion, where
 * the speed stays at 1, it sits at its set width.
 */
export function HeroHeadline({ children }: { children: ReactNode }) {
  const speed = useSiteSpeed();
  // 1 at the slowest, 0 at normal speed, -1 at the fastest.
  const stretch = speed <= 1 ? (1 - speed) / (1 - SPEED_MIN) : -(speed - 1) / (SPEED_MAX - 1);
  return (
    <h1
      style={{ "--stretch": stretch.toFixed(3) } as CSSProperties}
      className="hero-headline font-display leading-none tracking-[-0.03em]"
    >
      {children}
    </h1>
  );
}
