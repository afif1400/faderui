"use client";

import { MarqueeStrip } from "@/components/micro/marquee-strip";

const UPDATES = [
  "Build 1,204 passed",
  "p95 latency 38 ms",
  "3 deploys queued",
  "Cache hit rate 97%",
  "Error budget 99.95%",
  "Next release Friday",
];

export function MarqueeStripPreview() {
  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card px-3 py-2.5">
      <MarqueeStrip aria-label="Release status">
        {UPDATES.map((update) => (
          <span key={update} className="inline-flex items-center gap-2 whitespace-nowrap">
            <span aria-hidden="true" className="size-1 rounded-full bg-foreground/40" />
            {update}
          </span>
        ))}
      </MarqueeStrip>
    </div>
  );
}
