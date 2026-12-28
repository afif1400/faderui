"use client";

import { FlipCard } from "@/components/ui/flip-card";

export function FlipCardCell() {
  return (
    <FlipCard
      label="Word of the day"
      className="w-full max-w-60"
      front={
        <div className="flex min-h-22 flex-col justify-between">
          <span className="text-sm text-muted-foreground">Spanish</span>
          <p className="text-2xl font-semibold tracking-tight">madrugada</p>
        </div>
      }
      back={
        <div className="flex min-h-22 flex-col justify-between">
          <span className="text-sm text-muted-foreground">Meaning</span>
          <p className="text-base leading-snug font-medium">The hours before dawn</p>
        </div>
      }
    />
  );
}
