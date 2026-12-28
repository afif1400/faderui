"use client";

import { RollingCounter } from "@/components/micro/rolling-counter";
import { useBeat } from "./use-beat";

export function RollingCounterCell() {
  const { ref, beat } = useBeat(1800);
  return (
    <div ref={ref}>
      <RollingCounter value={1248 + beat * 37} prefix="$" size="lg" format={(num) => num.toLocaleString("en-US")} />
    </div>
  );
}
