"use client";

import { JogWheel } from "@/components/ui/jog-wheel";

export function JogWheelCell() {
  return <JogWheel aria-label="Frame" defaultValue={79} size={140} detents={24} sound />;
}
