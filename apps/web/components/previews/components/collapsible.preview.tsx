"use client";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const CHANGES = [
  "Measured height transitions honor the Speed fader and reduced motion.",
  "Unmounts closed panels cleanly or preserves fields with keepMounted.",
  "Opt-in tactile tick sound plays only after uncanceled state changes.",
] as const;

export function CollapsiblePreview() {
  return (
    <div className="w-full max-w-md">
      <Collapsible defaultOpen sound>
        <CollapsibleTrigger>
          <span className="flex flex-col">
            <span>Release v1.4 notes</span>
            <span className="text-xs font-normal text-muted-foreground">
              3 highlights in this build
            </span>
          </span>
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <ul className="flex flex-col gap-1.5 list-disc pl-4">
            {CHANGES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  );
}
