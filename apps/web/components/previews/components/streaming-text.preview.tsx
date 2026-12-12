"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  StreamingText,
  type StreamingEffect,
  type StreamingUnit,
} from "@/components/ui/streaming-text";

const SAMPLE_RESPONSE =
  "Installed switch.tsx and scoped Fader UI theme tokens into your repository. Every interactive control registers with createAgent() so keyboard users and AI agents share the exact same state machine.";

type DemoMode = "blur" | "fade" | "char";

const MODE_CONFIG: Record<
  DemoMode,
  { effect: StreamingEffect; unit: StreamingUnit; intervalMs: number }
> = {
  blur: { effect: "blur", unit: "word", intervalMs: 55 },
  fade: { effect: "fade", unit: "word", intervalMs: 48 },
  char: { effect: "fade", unit: "char", intervalMs: 18 },
};

export function StreamingTextPreview() {
  const [mode, setMode] = useState<DemoMode>("blur");
  const config = MODE_CONFIG[mode];

  return (
    <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-surface-2/35 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex size-5 items-center justify-center rounded-md border border-border bg-card text-foreground"
          >
            <Sparkles className="size-3" />
          </span>
          <span className="text-xs font-medium text-foreground">Fader Agent</span>
        </div>

        <SegmentedControl
          size="sm"
          sound
          aria-label="Streaming reveal effect"
          value={mode}
          onValueChange={(next) => {
            if (next) setMode(next as DemoMode);
          }}
        >
          <SegmentedControlItem value="blur" className="h-6 px-2 text-[11px]">
            Blur-in
          </SegmentedControlItem>
          <SegmentedControlItem value="fade" className="h-6 px-2 text-[11px]">
            Fade
          </SegmentedControlItem>
          <SegmentedControlItem value="char" className="h-6 px-2 text-[11px]">
            Char
          </SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div className="p-4">
        <StreamingText
          key={mode}
          sound
          showControls
          text={SAMPLE_RESPONSE}
          effect={config.effect}
          unit={config.unit}
          intervalMs={config.intervalMs}
        />
      </div>
    </div>
  );
}
