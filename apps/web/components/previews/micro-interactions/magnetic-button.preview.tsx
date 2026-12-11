"use client";

import { ArrowUpRight } from "lucide-react";
import { MagneticButton } from "@/components/micro/magnetic-button";

export function MagneticButtonPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 py-4">
      <MagneticButton sound>
        <span>Launch workspace</span>
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </MagneticButton>
      <MagneticButton variant="outline" strength={8} sound>
        Explore tokens
      </MagneticButton>
    </div>
  );
}
