"use client";

import { useState } from "react";
import { SaveIndicator, type SaveIndicatorStatus } from "@/components/micro/save-indicator";
import { Button } from "@/components/ui/button";

const STATES: SaveIndicatorStatus[] = ["idle", "saving", "saved", "error"];

export function SaveIndicatorPreview() {
  const [status, setStatus] = useState<SaveIndicatorStatus>("saved");

  return (
    <div className="flex flex-col items-center gap-4">
      <SaveIndicator status={status} />
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {STATES.map((item) => (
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
