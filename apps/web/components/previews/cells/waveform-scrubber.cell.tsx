"use client";

import { WaveformScrubber } from "@/components/ui/waveform-scrubber";

// Peaks of a short phrase: it swells, breathes and swells again.
const PEAKS = Array.from({ length: 240 }, (_, i) => {
  const phrase = Math.abs(Math.sin((i / 240) * Math.PI * 3)) ** 0.7;
  return Math.max(0.05, phrase * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37))));
});

export function WaveformScrubberCell() {
  return <WaveformScrubber aria-label="Recording" peaks={PEAKS} duration={34} defaultPosition={13} height={72} sound />;
}
