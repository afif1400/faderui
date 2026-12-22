"use client";

import { Knob } from "@/components/ui/knob";

const pan = (value: number) => (value === 0 ? "C" : value < 0 ? `L ${-value}` : `R ${value}`);

export function KnobPreview() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-6">
      <Knob label="Input" min={-24} max={24} defaultValue={-3} step={0.5} detents={[0]} resetValue={0} unit="dB" bipolar size="lg" sound />
      <Knob label="Pan" min={-50} max={50} defaultValue={-18} detents={[0]} resetValue={0} formatValue={pan} bipolar size="lg" sound />
      <Knob label="Drive" defaultValue={42} unit="%" gesture="circular" size="lg" sound />
      <Knob label="Mix" defaultValue={65} unit="%" size="lg" sound />
    </div>
  );
}
