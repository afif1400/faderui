"use client";

import { type EqBand, EqCurve } from "@/components/ui/eq-curve";

const BANDS: EqBand[] = [
  { id: "body", type: "lowShelf", frequency: 140, gain: 5, q: 0.71 },
  { id: "mud", type: "bell", frequency: 620, gain: -7, q: 1.3 },
  { id: "air", type: "highShelf", frequency: 6000, gain: 6, q: 0.71 },
];

export function EqCurveCell() {
  // The curve alone: its buttons are for the component's own page.
  return (
    <div className="h-[154px] w-full overflow-hidden rounded-xl">
      <EqCurve aria-label="Equalizer" defaultValue={BANDS} height={152} sound />
    </div>
  );
}
