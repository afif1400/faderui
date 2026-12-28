"use client";

import { CheckCircle2, X } from "lucide-react";
import { Still } from "./still";

export function ToastCell() {
  return (
    <Still>
      <div className="relative flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.24)]">
        <CheckCircle2 className="size-4 text-success" />
        <span className="text-sm font-medium">Changes saved</span>
        <span className="ml-auto inline-flex h-7 items-center rounded-full border border-border bg-surface-2 px-3 text-xs font-medium">Undo</span>
        <X className="mr-1 size-3.5 text-muted-foreground" />
      </div>
    </Still>
  );
}
