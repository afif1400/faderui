"use client";

import { Popup, Still } from "./still";

export function HoverCardCell() {
  return (
    <Still className="w-full max-w-64 gap-2.5">
      <p className="text-sm text-muted-foreground">
        Reviewed by <span className="font-medium text-foreground underline decoration-border-strong underline-offset-4">@mayalin</span>
      </p>
      <Popup className="flex items-start gap-3 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-semibold">ML</span>
        <span>
          <span className="block text-sm font-semibold">Maya Lin</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">Design engineer in Tokyo. Here since March 2024.</span>
        </span>
      </Popup>
    </Still>
  );
}
