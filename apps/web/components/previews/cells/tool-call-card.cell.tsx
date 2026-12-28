"use client";

import { ToolCallCard, ToolCallGroup } from "@/components/ui/tool-call-card";

export function ToolCallCardCell() {
  return (
    <ToolCallGroup>
      <ToolCallCard toolName="read_file" summary="switch.tsx" durationMs={14} args={{ path: "switch.tsx" }} result={{ lines: 48 }} />
      <ToolCallCard toolName="edit_file" summary="+12 −3" durationMs={38} args={{ path: "switch.tsx" }} result={{ ok: true }} />
      <ToolCallCard toolName="run_tests" status="running" args={{ filter: "switch" }} />
    </ToolCallGroup>
  );
}
