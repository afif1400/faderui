"use client";

import { CopyBadge } from "@/components/micro/copy-badge";

export function CopyBadgePreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <CopyBadge value="pk_live_9f4a2c8e" sound />
      <CopyBadge value="https://example.com/api/v1" label="example.com/api/v1" variant="outline" sound />
      <CopyBadge value="c093af9" sound />
    </div>
  );
}
