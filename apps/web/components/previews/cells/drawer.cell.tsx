"use client";

import { Copy, Download } from "lucide-react";
import { Still } from "./still";

export function DrawerCell() {
  return (
    <Still>
      <div className="h-60 w-full rounded-t-2xl border border-b-0 border-border bg-card px-5 pt-3 shadow-[0_-4px_18px_-10px_rgb(0_0_0/0.18)]">
        <span className="mx-auto block h-1.5 w-11 rounded-full bg-border-strong" />
        <p className="mt-4 font-semibold tracking-tight">Share</p>
        <div className="mt-3 flex flex-col divide-y divide-border text-sm">
          <span className="flex h-11 items-center gap-3">
            <Copy className="size-4 text-muted-foreground" />
            Copy the link
          </span>
          <span className="flex h-11 items-center gap-3">
            <Download className="size-4 text-muted-foreground" />
            Save as a file
          </span>
        </div>
      </div>
    </Still>
  );
}
