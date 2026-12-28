"use client";

import { Badge } from "@/components/ui/badge";

export function BadgeCell() {
  return (
    <div className="flex items-center gap-2.5">
      <Badge tone="success" dot>
        Live
      </Badge>
      <Badge tone="info">Beta</Badge>
      <Badge tone="warning" variant="outline">
        Expires soon
      </Badge>
      <Badge variant="solid">New</Badge>
    </div>
  );
}
