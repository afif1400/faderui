"use client";

import { Still } from "./still";

export function AgentCursorCell() {
  return (
    <Still className="w-full max-w-60 pb-7">
      <div className="flex w-full justify-between pb-3 text-sm font-medium">
        Weight
        <span className="font-normal text-muted-foreground tabular-nums">400</span>
      </div>
      <div className="relative h-1.5 w-full rounded-full bg-surface-3">
        <span className="absolute inset-y-0 left-0 w-[46%] rounded-full bg-foreground" />
        <span className="absolute top-1/2 left-[46%] size-4 -translate-1/2 rounded-full border-2 border-foreground bg-background" />
        <span className="absolute top-1 left-[47%]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 overflow-visible fill-fader-accent stroke-background drop-shadow-md" strokeWidth={1.75} strokeLinejoin="round">
            <path d="M3.4 3.4 20.2 9.7 12.6 12.6 9.7 20.2Z" />
          </svg>
          <span className="absolute top-5.5 left-5.5 block h-7 w-max rounded-full bg-fader-accent px-3 text-xs leading-7 font-medium text-fader-accent-foreground shadow-lg">
            Set Weight to 400
          </span>
        </span>
      </div>
    </Still>
  );
}
