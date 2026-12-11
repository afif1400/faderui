"use client";

import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@/components/ui/meter";

const QUOTAS = [
  { label: "Workspace storage", value: 42, low: 60, high: 85, optimum: 20 },
  { label: "Monthly bandwidth", value: 74, low: 60, high: 85, optimum: 20 },
  { label: "API rate limit", value: 93, low: 60, high: 85, optimum: 20 },
] as const;

export function MeterPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
      {QUOTAS.map((quota) => (
        <Meter
          key={quota.label}
          value={quota.value}
          low={quota.low}
          high={quota.high}
          optimum={quota.optimum}
        >
          <div className="flex items-center justify-between gap-2">
            <MeterLabel>{quota.label}</MeterLabel>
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
