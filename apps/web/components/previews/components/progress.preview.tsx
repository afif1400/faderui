"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@/components/ui/progress";

export function ProgressPreview() {
  const [value, setValue] = useState<number | null>(64);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Progress value={value} variant={value === 100 ? "success" : "accent"}>
        <div className="flex items-center justify-between gap-2">
          <ProgressLabel>
            {value === null
              ? "Connecting to build worker"
              : value === 100
                ? "Export complete"
                : "Exporting bundle"}
          </ProgressLabel>
          <ProgressValue />
        </div>
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setValue((current) => (current === null ? 25 : Math.min(100, current + 18)))}
        >
          Advance
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setValue((current) => (current === null ? 64 : null))}
        >
          {value === null ? "Determinate" : "Indeterminate"}
        </Button>
      </div>
    </div>
  );
}
