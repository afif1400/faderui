"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Gauge, type GaugeZone } from "@/components/ui/gauge";

const TEMPERATURE_ZONES: GaugeZone[] = [
  { from: 20, to: 45, label: "Cool", tone: "accent" },
  { from: 45, to: 75, label: "Normal", tone: "success" },
  { from: 75, to: 90, label: "Hot", tone: "warning" },
  { from: 90, to: 105, label: "Throttling", tone: "destructive" },
];

const AIR_ZONES: GaugeZone[] = [
  { from: 0, to: 50, label: "Good", tone: "success" },
  { from: 50, to: 100, label: "Moderate", tone: "neutral" },
  { from: 100, to: 150, label: "Unhealthy for some", tone: "warning" },
  { from: 150, to: 300, label: "Unhealthy", tone: "destructive" },
];

const READINGS = [
  { cpu: 58, air: 42 },
  { cpu: 81, air: 96 },
  { cpu: 94, air: 168 },
  { cpu: 37, air: 121 },
];

export function GaugePreview() {
  const [step, setStep] = useState(0);
  const reading = READINGS[step % READINGS.length] ?? READINGS[0];

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-5">
      <div className="grid w-full justify-items-center gap-3 sm:grid-cols-2">
        <Gauge label="CPU temperature" value={reading.cpu} min={20} max={105} unit="°C" zones={TEMPERATURE_ZONES} />
        <Gauge label="Air quality index" value={reading.air} min={0} max={300} zones={AIR_ZONES} variant="circle" />
      </div>
      <Button variant="outline" size="sm" onClick={() => setStep((current) => current + 1)}>
        Next reading
      </Button>
    </div>
  );
}
