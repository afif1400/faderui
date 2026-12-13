"use client";

import { DiffSlider } from "@/components/micro/diff-slider";

function Wireframe() {
  return (
    <div className="flex size-full flex-col gap-2 bg-surface-2 p-5 pt-11">
      <div className="h-3 w-1/3 rounded border border-dashed border-muted-foreground/50" />
      <div className="flex flex-1 gap-2">
        <div className="flex-1 rounded-md border border-dashed border-muted-foreground/50" />
        <div className="flex w-1/3 flex-col gap-2">
          <div className="h-1/2 rounded-md border border-dashed border-muted-foreground/50" />
          <div className="flex-1 rounded-md border border-dashed border-muted-foreground/50" />
        </div>
      </div>
      <div className="h-2 w-1/2 rounded border border-dashed border-muted-foreground/50" />
    </div>
  );
}

function Rendered() {
  return (
    <div className="flex size-full flex-col gap-2 bg-card p-5 pt-11">
      <div className="h-3 w-1/3 rounded bg-foreground/80" />
      <div className="flex flex-1 gap-2">
        <div className="flex-1 rounded-md bg-linear-to-br from-foreground/15 to-foreground/5" />
        <div className="flex w-1/3 flex-col gap-2">
          <div className="h-1/2 rounded-md bg-foreground/10" />
          <div className="flex-1 rounded-md bg-foreground/20" />
        </div>
      </div>
      <div className="h-2 w-1/2 rounded bg-muted-foreground/40" />
    </div>
  );
}

export function DiffSliderPreview() {
  return (
    <div className="w-full max-w-md">
      <DiffSlider before={<Wireframe />} after={<Rendered />} aria-label="Layout comparison" sound />
    </div>
  );
}
