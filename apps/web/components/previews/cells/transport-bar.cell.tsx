"use client";

import { TransportBar } from "@/components/ui/transport-bar";

export function TransportBarCell() {
  return <TransportBar aria-label="Song" duration={32} tempo={120} defaultPosition={8} defaultLooping defaultLoopRange={{ start: 8, end: 16 }} sound />;
}
