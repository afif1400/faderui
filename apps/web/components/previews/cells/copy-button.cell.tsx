"use client";

import { CopyButton } from "@/components/micro/copy-button";

export function CopyButtonCell() {
  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pr-1 pl-4 shadow-xs">
      <code className="font-mono text-[13px] text-foreground">bun add motion</code>
      <CopyButton value="bun add motion" size="sm" variant="ghost" sound />
    </div>
  );
}
