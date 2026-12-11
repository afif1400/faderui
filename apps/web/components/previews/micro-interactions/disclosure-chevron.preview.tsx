"use client";

import { useId, useState } from "react";
import { DisclosureChevron } from "@/components/micro/disclosure-chevron";

export function DisclosureChevronPreview() {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-2">
      <DisclosureChevron
        expanded={expanded}
        onExpandedChange={setExpanded}
        controls={panelId}
        variant="outline"
        sound
      >
        Advanced motion tokens
      </DisclosureChevron>
      {expanded ? (
        <div
          id={panelId}
          className="w-full rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground shadow-xs"
        >
          Spring tokens derive CSS linear easing curves and stay synchronized with reduced motion.
        </div>
      ) : null}
    </div>
  );
}
