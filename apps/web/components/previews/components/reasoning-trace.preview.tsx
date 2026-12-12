"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ReasoningTrace,
  type ReasoningStatus,
  type ReasoningStep,
} from "@/components/ui/reasoning-trace";

const COMPLETED_STEPS: ReasoningStep[] = [
  {
    id: "inspect",
    title: "Inspected installed UI SDK primitives",
    detail: "Confirmed @ui-sdk/react 0.1.0-beta.25 and Tailwind v4 layer order in globals.css.",
    status: "done",
    durationMs: 420,
  },
  {
    id: "tokens",
    title: "Mapped scoped monochrome design tokens",
    detail: "Kept --fader-accent isolated from shadcn --accent and preserved spring easing.",
    status: "done",
    durationMs: 680,
  },
  {
    id: "verify",
    title: "Verified createAgent() snapshot & axe rules",
    detail: "Disclosure actions and keyboard triggers passed with zero accessibility violations.",
    status: "done",
    durationMs: 1140,
  },
];

export function ReasoningTracePreview() {
  const [phase, setPhase] = useState<number>(3);
  const [elapsedMs, setElapsedMs] = useState<number>(2240);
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
    setElapsedMs(300);

    timersRef.current.push(
      setTimeout(() => {
        setPhase(1);
        setElapsedMs(900);
      }, 850),
      setTimeout(() => {
        setPhase(2);
        setElapsedMs(1600);
      }, 1750),
      setTimeout(() => {
        setPhase(3);
        setElapsedMs(2240);
      }, 2650),
    );
  };

  const status: ReasoningStatus = phase < 3 ? "thinking" : "done";
  const steps: ReasoningStep[] = COMPLETED_STEPS.map((step, index) => {
    if (index < phase) return step;
    if (index === phase) return { ...step, status: "running", durationMs: undefined };
    return { ...step, status: "pending", durationMs: undefined };
  });

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <ReasoningTrace
        sound
        defaultOpen
        status={status}
        durationMs={elapsedMs}
        steps={steps}
      />
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-ink-3">
          {status === "thinking" ? "Streaming chain of thought…" : "Complete · Click header to fold"}
        </span>
        <Button size="sm" variant="outline" sound onClick={replay}>
          <RotateCcw className="size-3" aria-hidden="true" />
          <span>Replay thinking</span>
        </Button>
      </div>
    </div>
  );
}
