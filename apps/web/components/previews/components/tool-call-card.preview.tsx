"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ToolCallCard, type ToolCallStatus } from "@/components/ui/tool-call-card";

export function ToolCallCardPreview() {
  const [status, setStatus] = useState<ToolCallStatus>("success");
  const [duration, setDuration] = useState<number>(38);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const rerun = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("running");
    setDuration(0);
    timerRef.current = setTimeout(() => {
      setStatus("success");
      setDuration(41);
    }, 1100);
  };

  return (
    <div className="flex w-full max-w-lg flex-col gap-2.5">
      <ToolCallCard
        sound
        defaultOpen
        toolName="get_component_docs"
        summary="switch"
        status={status}
        durationMs={status === "running" ? undefined : duration}
        args={{ slug: "switch", includeSource: true, version: "0.1.0-beta.25" }}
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
        status="success"
        durationMs={124}
        args={{ target: "components/ui/switch.tsx", standard: "wcag2aa" }}
        result={{ passed: true, violations: 0, keyboardNav: true }}
      />
      <div className="flex justify-end pt-0.5">
        <Button size="sm" variant="outline" sound onClick={rerun} disabled={status === "running"}>
          <RotateCcw className="size-3" aria-hidden="true" />
          <span>{status === "running" ? "Running tool…" : "Re-run tool"}</span>
        </Button>
      </div>
    </div>
  );
}
