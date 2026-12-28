"use client";

import { ContextMeter } from "@/components/ui/context-meter";

export function ContextMeterCell() {
  const breakdown = { system: 6400, files: 38000, messages: 61500, tools: 14200 };
  return (
    <div className="flex items-center justify-center gap-4">
      <ContextMeter used={120100} limit={200000} breakdown={breakdown} />
      <ContextMeter variant="bar" used={120100} limit={200000} breakdown={breakdown} aria-label="Context, as a bar" />
    </div>
  );
}
