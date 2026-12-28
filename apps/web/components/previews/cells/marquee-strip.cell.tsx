"use client";

import { MarqueeStrip } from "@/components/micro/marquee-strip";

export function MarqueeStripCell() {
  return (
    <MarqueeStrip aria-label="Release status" className="w-full">
      {["Build 1,204 passed", "p95 latency 38 ms", "3 deploys queued", "Cache hit rate 97%"].map((update) => (
        <span key={update} className="inline-flex items-center gap-2 whitespace-nowrap">
          <span aria-hidden="true" className="size-1 rounded-full bg-foreground/40" />
          {update}
        </span>
      ))}
    </MarqueeStrip>
  );
}
