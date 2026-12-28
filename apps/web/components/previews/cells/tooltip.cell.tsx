"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Still } from "./still";

export function TooltipCell() {
  return (
    <Still className="gap-2.5">
      <span className="relative inline-flex items-center gap-2 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-[0_10px_24px_-10px_rgb(0_0_0/0.32)]">
        Copy link
        <span className="rounded bg-primary-foreground/15 px-1 py-0.5 font-mono text-[10px] leading-none text-primary-foreground/85">⌘C</span>
        <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-primary" />
      </span>
      <Button variant="outline" size="icon" className="border-border-strong bg-surface-2">
        <Copy className="size-4" />
      </Button>
    </Still>
  );
}
