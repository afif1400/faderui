"use client";

import { XYPad } from "@/components/ui/xy-pad";

export function XYPadCell() {
  return <XYPad aria-label="Filter" className="max-w-none [&_.aspect-square]:aspect-[2/1]" defaultValue={{ x: 62, y: 72 }} xAxis={{ label: "Cutoff" }} yAxis={{ label: "Resonance" }} />;
}
