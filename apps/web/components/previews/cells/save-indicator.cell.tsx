"use client";

import { SaveIndicator, type SaveIndicatorStatus } from "@/components/micro/save-indicator";
import { useBeat } from "./use-beat";

export function SaveIndicatorCell() {
  const { ref, beat } = useBeat(1500);
  const states: SaveIndicatorStatus[] = ["saved", "saving"];
  return (
    <div ref={ref}>
      <SaveIndicator status={states[beat % 2] ?? "saved"} />
    </div>
  );
}
