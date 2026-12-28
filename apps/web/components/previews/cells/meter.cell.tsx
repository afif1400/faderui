"use client";

import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/components/ui/meter";

export function MeterCell() {
  return (
    <div className="flex w-full max-w-60 flex-col gap-5">
      {[
        ["Storage", 42],
        ["Requests", 93],
      ].map(([label, value]) => (
        <Meter key={label} value={value as number} low={60} high={85} optimum={20}>
          <div className="flex items-center justify-between gap-2">
            <MeterLabel>{label}</MeterLabel>
            <MeterValue />
          </div>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      ))}
    </div>
  );
}
