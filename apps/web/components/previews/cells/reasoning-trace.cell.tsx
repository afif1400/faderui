"use client";

import { ReasoningTrace } from "@/components/ui/reasoning-trace";

export function ReasoningTraceCell() {
  return (
    <ReasoningTrace
      defaultOpen
      durationMs={4200}
      steps={[
        { id: "1", title: "Find last night's charges" },
        { id: "2", title: "Match each one to its delivery" },
        { id: "3", title: "Read the code that sends invoices" },
      ]}
    />
  );
}
