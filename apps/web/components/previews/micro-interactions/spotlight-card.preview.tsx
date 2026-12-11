"use client";

import { useState } from "react";
import { SpotlightCard } from "@/components/micro/spotlight-card";
import { Button } from "@/components/ui/button";

export function SpotlightCardPreview() {
  const [activated, setActivated] = useState(false);

  return (
    <SpotlightCard className="w-full max-w-sm">
      <div className="flex flex-col gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">Pointer-tracked surface</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Move a pointer across this card to reveal a soft accent glow. Touch devices and reduced
            motion stay completely calm.
          </p>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Button size="sm" onClick={() => setActivated((current) => !current)}>
            {activated ? "Enabled" : "Try highlight"}
          </Button>
        </div>
      </div>
    </SpotlightCard>
  );
}
