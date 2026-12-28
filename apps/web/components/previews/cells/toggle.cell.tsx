"use client";

import { Bold, Italic, Underline } from "lucide-react";
import { Toggle, ToggleGroup, ToggleIcon } from "@/components/ui/toggle";

export function ToggleCell() {
  return (
    <ToggleGroup multiple defaultValue={["bold"]} aria-label="Style" sound>
      {[
        ["bold", Bold],
        ["italic", Italic],
        ["underline", Underline],
      ].map(([value, Icon]) => {
        const Glyph = Icon as typeof Bold;
        return (
          <Toggle key={value as string} value={value as string} aria-label={value as string}>
            <ToggleIcon>
              <Glyph />
            </ToggleIcon>
          </Toggle>
        );
      })}
    </ToggleGroup>
  );
}
