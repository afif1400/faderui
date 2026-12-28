"use client";

import { SpotlightCard } from "@/components/micro/spotlight-card";

export function SpotlightCardCell() {
  return (
    <SpotlightCard className="w-full">
      <p className="text-sm font-semibold">Studio</p>
      <p className="mt-1 text-sm text-muted-foreground">Move the pointer over me.</p>
    </SpotlightCard>
  );
}
