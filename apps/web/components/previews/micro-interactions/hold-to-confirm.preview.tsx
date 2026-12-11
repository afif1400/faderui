"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";

export function HoldToConfirmPreview() {
  const [count, setCount] = useState(0);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <HoldToConfirm
          durationMs={900}
          sound
          onConfirm={() => setCount((current) => current + 1)}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          <span>Hold to delete</span>
        </HoldToConfirm>
        <HoldToConfirm
          variant="primary"
          durationMs={700}
          sound
          onConfirm={() => setCount((current) => current + 1)}
        >
          Hold to publish
        </HoldToConfirm>
      </div>
      <p className="text-xs text-muted-foreground">
        Confirmed {count} {count === 1 ? "time" : "times"}
      </p>
    </div>
  );
}
