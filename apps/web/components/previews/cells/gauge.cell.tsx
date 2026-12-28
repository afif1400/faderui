"use client";

import { Gauge } from "@/components/ui/gauge";

export function GaugeCell() {
  return (
    <Gauge
      aria-label="Temperature"
      className="border-0 bg-transparent p-0 shadow-none"
      value={58}
      min={20}
      max={105}
      unit="°C"
      zones={[
        { from: 20, to: 45, label: "Cool", tone: "accent" },
        { from: 45, to: 75, label: "Normal", tone: "success" },
        { from: 75, to: 90, label: "Hot", tone: "warning" },
        { from: 90, to: 105, label: "Too hot", tone: "destructive" },
      ]}
    />
  );
}
