"use client";

import { DiffSlider } from "@/components/micro/diff-slider";
import { cn } from "@/lib/utils";

/** One small page, as an outline or filled in. */
function Page({ filled }: { filled?: boolean }) {
  const block = filled ? "bg-foreground/15" : "border border-dashed border-muted-foreground/50";
  return (
    <div className={cn("flex size-full flex-col gap-2 p-4 pt-10", filled ? "bg-card" : "bg-surface-2")}>
      <div className="flex flex-1 gap-2">
        <div className={cn("flex-1 rounded-md", block)} />
        <div className="flex w-1/3 flex-col gap-2">
          <div className={cn("flex-1 rounded-md", block)} />
          <div className={cn("flex-1 rounded-md", block)} />
        </div>
      </div>
      <div className={cn("h-2.5 w-1/2 rounded", block)} />
    </div>
  );
}

export function DiffSliderCell() {
  return (
    <div className="w-full">
      <DiffSlider before={<Page />} after={<Page filled />} aria-label="Outline and finished page" sound />
    </div>
  );
}
