"use client";

import { useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { VoiceInput, type VoiceInputMode } from "@/components/ui/voice-input";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });

/** This page has no speech service, so it reports what it received instead of inventing words. */
async function describeClip(audio: Blob, { signal, duration }: { signal: AbortSignal; duration: number }) {
  await wait(900, signal);
  const seconds = (duration / 1000).toFixed(1);
  const size = Math.max(1, Math.round(audio.size / 1024));
  return `[${seconds} s clip, ${size} KB. Your speech service's text goes here.]`;
}

export function VoiceInputPreview() {
  const [mode, setMode] = useState<VoiceInputMode>("toggle");
  const [lines, setLines] = useState<string[]>([]);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs">
      <div className="min-h-16 px-2 pt-1 text-sm">
        {lines.length ? (
          <p className="text-foreground">{lines.join(" ")}</p>
        ) : (
          <p className="text-muted-foreground">Ask anything, or dictate it.</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <VoiceInput
          mode={mode}
          onTranscribe={describeClip}
          onTranscript={(text) => setLines((current) => [...current, text].slice(-3))}
        />
        <SegmentedControl<VoiceInputMode>
          aria-label="Mode"
          size="sm"
          value={mode}
          onValueChange={(next) => next && setMode(next)}
        >
          <SegmentedControlItem value="toggle">Toggle</SegmentedControlItem>
          <SegmentedControlItem value="hold">Hold</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>
  );
}
