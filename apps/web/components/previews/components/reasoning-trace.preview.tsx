"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ReasoningTrace,
  type ReasoningStatus,
} from "@/components/ui/reasoning-trace";

const THOUGHT_PARAGRAPHS = [
  "Checking the existing dialog exit transition in globals.css. Keyboard closes should stay instant via data-instant while pointer dismissals animate out on the 140ms ease-out curve.",
  "Verifying focus restoration and @ui-sdk/react disclosure state so createAgent().snapshot() sees open and closed states immediately without waiting on exit frames.",
];

export function ReasoningTracePreview() {
  const [phase, setPhase] = useState<number>(2);
  const [elapsedMs, setElapsedMs] = useState<number>(2400);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) clearTimeout(id);
    };
  }, []);

  const replay = () => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
    setPhase(0);
    setElapsedMs(600);

    timersRef.current.push(
      setTimeout(() => {
        setPhase(1);
        setElapsedMs(1500);
      }, 950),
      setTimeout(() => {
        setPhase(2);
        setElapsedMs(2400);
      }, 2100),
    );
  };

  const status: ReasoningStatus = phase < 2 ? "thinking" : "done";
  const visibleParagraphs =
    phase === 0 ? THOUGHT_PARAGRAPHS.slice(0, 1) : THOUGHT_PARAGRAPHS;

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <div className="relative">
        <ReasoningTrace
          sound
          defaultOpen
          status={status}
          durationMs={elapsedMs}
        >
          {visibleParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </ReasoningTrace>

        <button
          type="button"
          onClick={replay}
          aria-label="Replay thinking"
          className="absolute top-0.5 right-0 inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-ink-3 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          <span>Replay</span>
        </button>
      </div>

      <p className="text-[14px] leading-[1.68] text-foreground">
        Updated{" "}
        <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[12.5px]">
          dialog.tsx
        </code>{" "}
        to keep Escape and keyboard closes instant while pointer dismissals ease out smoothly,
        with zero axe violations.
      </p>
    </div>
  );
}
