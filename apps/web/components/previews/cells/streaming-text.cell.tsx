"use client";

import { StreamingText } from "@/components/ui/streaming-text";

export function StreamingTextCell() {
  return (
    <StreamingText text="The build is ready. **Three files** changed, and every check passed in 41 seconds." intervalMs={60} className="text-[15px] leading-relaxed" />
  );
}
