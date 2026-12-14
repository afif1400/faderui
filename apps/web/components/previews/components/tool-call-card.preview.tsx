"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ToolCallCard,
  ToolCallGroup,
  type ToolCallStatus,
} from "@/components/ui/tool-call-card";

export function ToolCallCardPreview() {
  const [step, setStep] = useState<number>(3);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) clearTimeout(id);
    };
  }, []);

  const replay = () => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
    setStep(0);

    timersRef.current.push(
      setTimeout(() => setStep(1), 650),
      setTimeout(() => setStep(2), 1400),
      setTimeout(() => setStep(3), 2150),
    );
  };

  const statusFor = (index: number): ToolCallStatus => {
    if (index < step) return "success";
    if (index === step) return "running";
    return "pending";
  };

  return (
    <div className="flex w-full max-w-lg flex-col gap-2.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="font-mono text-[11px] text-ink-3">
          {step < 3 ? `Running tool ${step + 1} of 3…` : "3 tool calls · 176ms"}
        </span>
        <button
          type="button"
          onClick={replay}
          disabled={step < 3}
          className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-ink-3 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          <span>Replay</span>
        </button>
      </div>

      <ToolCallGroup>
        <ToolCallCard
          sound
          toolName="read_file"
          summary="components/ui/switch.tsx"
          status={statusFor(0)}
          durationMs={statusFor(0) === "success" ? 14 : undefined}
          args={{ path: "components/ui/switch.tsx", lines: "1-48" }}
          result={{ linesRead: 48, primitive: "@ui-sdk/react/switch" }}
        />
        <ToolCallCard
          sound
          defaultOpen
          defaultTab="result"
          toolName="get_component_docs"
          summary="switch"
          status={statusFor(1)}
          durationMs={statusFor(1) === "success" ? 38 : undefined}
          args={{ slug: "switch", includeSource: true }}
          result={{
            name: "Switch",
            agentActions: ["toggle", "setChecked"],
            a11yViolations: 0,
          }}
        />
        <ToolCallCard
          sound
          toolName="verify_a11y"
          summary="0 violations"
          status={statusFor(2)}
          durationMs={statusFor(2) === "success" ? 124 : undefined}
          args={{ target: "components/ui/switch.tsx", standard: "wcag2aa" }}
          result={{ passed: true, violations: 0, keyboardNav: true }}
        />
      </ToolCallGroup>
    </div>
  );
}
