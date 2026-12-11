"use client";

import { Bold, Italic, Star, Underline } from "lucide-react";
import { Toggle, ToggleGroup, ToggleIcon } from "@/components/ui/toggle";

export function TogglePreview() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Toggle variant="outline" aria-label="Pin preset" defaultPressed sound>
        <ToggleIcon>
          <Star />
        </ToggleIcon>
        <span>Pin</span>
      </Toggle>

      <ToggleGroup multiple defaultValue={["bold"]} aria-label="Text formatting" sound>
        <Toggle value="bold" aria-label="Bold">
          <ToggleIcon>
            <Bold />
          </ToggleIcon>
        </Toggle>
        <Toggle value="italic" aria-label="Italic">
          <ToggleIcon>
            <Italic />
          </ToggleIcon>
        </Toggle>
        <Toggle value="underline" aria-label="Underline">
          <ToggleIcon>
            <Underline />
          </ToggleIcon>
        </Toggle>
      </ToggleGroup>
    </div>
  );
}
