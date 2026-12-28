"use client";

import { TapTempo } from "@/components/ui/tap-tempo";

export function TapTempoCell() {
  return <TapTempo label="Tempo" defaultBpm={96} sound />;
}
