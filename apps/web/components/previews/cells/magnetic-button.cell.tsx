"use client";

import { ArrowUpRight } from "lucide-react";
import { MagneticButton } from "@/components/micro/magnetic-button";

export function MagneticButtonCell() {
  return (
    <MagneticButton sound>
      <span>Launch</span>
      <ArrowUpRight className="size-4" aria-hidden="true" />
    </MagneticButton>
  );
}
