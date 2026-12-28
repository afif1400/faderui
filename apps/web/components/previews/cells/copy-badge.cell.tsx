"use client";

import { CopyBadge } from "@/components/micro/copy-badge";

export function CopyBadgeCell() {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <CopyBadge value="pk_live_9f4a2c8e" sound />
      <CopyBadge value="c093af9" sound />
    </div>
  );
}
