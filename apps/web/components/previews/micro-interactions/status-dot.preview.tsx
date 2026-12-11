"use client";

import { useState } from "react";
import { StatusDot, type StatusDotState } from "@/components/micro/status-dot";
import { Button } from "@/components/ui/button";

const STATUSES: StatusDotState[] = ["online", "syncing", "away", "busy", "offline"];

export function StatusDotPreview() {
  const [status, setStatus] = useState<StatusDotState>("online");

  return (
    <div className="flex flex-col items-center gap-4">
      <StatusDot status={status} />
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {STATUSES.map((item) => (
          <Button
            key={item}
            size="sm"
            variant={status === item ? "primary" : "outline"}
            onClick={() => setStatus(item)}
          >
            {item}
          </Button>
        ))}
      </div>
    </div>
  );
}
