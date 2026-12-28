"use client";

import { CardStack } from "@/components/ui/card-stack";

export function CardStackCell() {
  return (
    <CardStack
      label="Homes"
      choices={{ left: "Skip", right: "Keep" }}
      cards={[
        ["Alfama loft", "€1,450"],
        ["Porto studio", "€880"],
        ["Graça flat", "€1,720"],
      ].map(([name, rent]) => ({
        id: name,
        label: name,
        content: (
          <div className="flex min-h-20 flex-col justify-between">
            <p className="text-sm text-muted-foreground">{name}</p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{rent}</p>
          </div>
        ),
      }))}
    />
  );
}
