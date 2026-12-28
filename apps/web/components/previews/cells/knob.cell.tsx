"use client";

import { Knob } from "@/components/ui/knob";

export function KnobCell() {
  return (
    <div className="flex items-start justify-center gap-7">
      <Knob label="Drive" defaultValue={42} unit="%" sound />
      <Knob label="Tone" min={-24} max={24} defaultValue={-3} step={0.5} detents={[0]} resetValue={0} unit="dB" bipolar sound />
      <Knob label="Mix" defaultValue={72} unit="%" sound />
    </div>
  );
}
