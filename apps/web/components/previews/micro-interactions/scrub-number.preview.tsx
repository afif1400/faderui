"use client";

import { ScrubNumber } from "@/components/micro/scrub-number";

export function ScrubNumberPreview() {
  return (
    <div className="flex w-full max-w-64 flex-col gap-2">
      <ScrubNumber label="Opacity" min={0} max={100} defaultValue={72} unit="%" sound />
      <ScrubNumber label="Rotation" defaultValue={12} unit="°" sound />
      <ScrubNumber label="Blur" min={0} max={10} step={0.1} defaultValue={2.4} unit="px" sound />
    </div>
  );
}
