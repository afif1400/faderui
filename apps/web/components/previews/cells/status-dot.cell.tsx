"use client";

import { StatusDot } from "@/components/micro/status-dot";

export function StatusDotCell() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <StatusDot status="online" />
      <StatusDot status="away" />
      <StatusDot status="busy" />
      <StatusDot status="offline" />
    </div>
  );
}
