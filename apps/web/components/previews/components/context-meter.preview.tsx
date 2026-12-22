"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ContextMeter, type ContextMeterBreakdown } from "@/components/ui/context-meter";

const LIMIT = 200_000;
const START: Required<ContextMeterBreakdown> = { system: 6_400, files: 38_000, messages: 61_500, tools: 14_200 };

const sum = (breakdown: Required<ContextMeterBreakdown>) =>
  breakdown.system + breakdown.files + breakdown.messages + breakdown.tools;

export function ContextMeterPreview() {
  const [breakdown, setBreakdown] = useState(START);
  const used = sum(breakdown);

  // A turn adds the question, the answer and the tool output it read.
  const addTurn = () =>
    setBreakdown((now) => {
      const room = LIMIT - sum(now);
      const messages = Math.min(room, 16_800);
      const tools = Math.min(room - messages, 7_300);
      return { ...now, messages: now.messages + messages, tools: now.tools + tools };
    });

  // Compacting summarizes older turns and drops stale tool output.
  const compact = () =>
    new Promise<void>((resolve) =>
      setTimeout(() => {
        setBreakdown((now) => ({ ...now, messages: Math.round(now.messages * 0.25), tools: Math.round(now.tools * 0.2) }));
        resolve();
      }, 900),
    );

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card p-2 ps-4 shadow-xs">
        <span className="min-w-0 truncate text-sm text-muted-foreground">Refactor the billing worker</span>
        <ContextMeter used={used} limit={LIMIT} breakdown={breakdown} onCompact={compact} />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ContextMeter variant="bar" used={used} limit={LIMIT} breakdown={breakdown} aria-label="Context (bar)" />
        <Button variant="outline" size="sm" onClick={addTurn} disabled={used >= LIMIT}>
          Add a turn
        </Button>
      </div>
    </div>
  );
}
