"use client";

import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Underline } from "lucide-react";
import { Toggle, ToggleGroup, ToggleIcon } from "@/components/ui/toggle";
import { Toolbar, ToolbarSeparator } from "@/components/ui/toolbar";

export function ToolbarCell() {
  return (
    <Toolbar aria-label="Text">
      <ToggleGroup multiple defaultValue={["bold"]} size="sm" variant="ghost" aria-label="Style" className="border-0 bg-transparent p-0" sound>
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
      <ToolbarSeparator />
      <ToggleGroup defaultValue={["left"]} deselectable={false} size="sm" variant="ghost" aria-label="Alignment" className="border-0 bg-transparent p-0" sound>
        <Toggle value="left" aria-label="Left">
          <ToggleIcon>
            <AlignLeft />
          </ToggleIcon>
        </Toggle>
        <Toggle value="center" aria-label="Center">
          <ToggleIcon>
            <AlignCenter />
          </ToggleIcon>
        </Toggle>
        <Toggle value="right" aria-label="Right">
          <ToggleIcon>
            <AlignRight />
          </ToggleIcon>
        </Toggle>
      </ToggleGroup>
    </Toolbar>
  );
}
