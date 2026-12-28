"use client";

import { Bike } from "lucide-react";
import { ExpandableCard } from "@/components/ui/expandable-card";

export function ExpandableCardCell() {
  return (
    <ExpandableCard
      title="Douro river ride"
      summary="Saturday 10:00, 24 km"
      media={
        <span className="grid size-11 place-items-center rounded-xl bg-surface-2">
          <Bike className="size-5" strokeWidth={1.6} />
        </span>
      }
    >
      <p>Two bikes and helmets are waiting at the shop beside the bridge.</p>
    </ExpandableCard>
  );
}
