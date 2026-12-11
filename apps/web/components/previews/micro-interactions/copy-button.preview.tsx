"use client";

import { CopyButton } from "@/components/micro/copy-button";

const COMMAND = "bunx --bun shadcn@latest add @faderui/button";

export function CopyButtonPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card py-1.5 pr-1.5 pl-3 shadow-xs">
        <code className="font-mono text-xs text-foreground">{COMMAND}</code>
        <CopyButton value={COMMAND} size="sm" variant="ghost" sound />
      </div>
      <CopyButton value={COMMAND} variant="primary" sound>
        Copy command
      </CopyButton>
    </div>
  );
}
