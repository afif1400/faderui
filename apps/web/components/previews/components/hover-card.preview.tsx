"use client";

import {
  HoverCard,
  HoverCardArrow,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

export function HoverCardPreview() {
  return (
    <p className="text-sm text-muted-foreground">
      Reviewed by{" "}
      <HoverCard delay={250} closeDelay={150}>
        <HoverCardTrigger href="https://example.com/people/maya-lin">@mayalin</HoverCardTrigger>
        <HoverCardContent side="bottom" align="center" sideOffset={10}>
          <HoverCardArrow />
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-xs font-semibold text-foreground"
            >
              ML
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">Maya Lin</span>
                <span className="text-xs text-muted-foreground">@mayalin</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Design engineer focused on accessible motion systems, tactile interfaces, and
                keyboard-first workflows.
              </p>
              <p className="pt-1 text-[11px] text-muted-foreground">Joined March 2024 · Tokyo</p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>{" "}
      for the release checklist.
    </p>
  );
}
