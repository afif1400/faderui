"use client";

import { AudioMeter } from "@/components/micro/audio-meter";
import { useBeat } from "./use-beat";

/** A made-up signal: a slow swell with a little jitter, twelve times a second. */
export function AudioMeterCell() {
  const { ref, beat } = useBeat(84);
  const t = beat * 0.084;
  const level = Math.min(0.96, 0.5 + 0.24 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 7.1));
  const samples = Array.from({ length: 96 }, (_, i) => {
    const x = i / 95;
    return (0.6 * Math.sin(x * 21 + t * 9) + 0.3 * Math.sin(x * 47 - t * 13)) * (0.5 + 0.5 * Math.sin(x * 5 - t * 2.3));
  });
  return (
    <div ref={ref} className="flex w-full flex-col gap-4">
      <AudioMeter label="Master" level={level} />
      <AudioMeter label="Scope" variant="scope" level={level} samples={samples} />
    </div>
  );
}
