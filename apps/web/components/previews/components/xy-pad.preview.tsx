"use client";

import { XYPad } from "@/components/ui/xy-pad";

/** Cutoff runs 20 Hz to 20 kHz on an even position, so each tenfold takes the same distance. */
const cutoff = (position: number) => {
  const hz = 20 * 1000 ** (position / 100);
  return hz >= 1000 ? `${(hz / 1000).toFixed(hz >= 10000 ? 0 : 1)} kHz` : `${Math.round(hz)} Hz`;
};

export function XYPadPreview() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-8">
      <XYPad
        label="Filter"
        defaultValue={{ x: 62, y: 35 }}
        xAxis={{ label: "Cutoff", format: cutoff }}
        yAxis={{ label: "Resonance", format: (value) => `${value}%` }}
      />
      <XYPad
        label="Stereo field"
        xAxis={{ label: "Pan", min: -50, max: 50, format: (v) => (v === 0 ? "C" : v < 0 ? `L ${-v}` : `R ${v}`) }}
        yAxis={{ label: "Depth", format: (value) => `${value}%` }}
        grid={8}
        snapToGrid
        springBack
        rest={{ x: 0, y: 50 }}
        sound
      />
    </div>
  );
}
