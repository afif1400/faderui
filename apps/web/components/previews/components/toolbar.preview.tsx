"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Link2,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { Toggle, ToggleGroup, ToggleIcon } from "@/components/ui/toggle";
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarLink,
  ToolbarSeparator,
} from "@/components/ui/toolbar";

export function ToolbarPreview() {
  const [note, setNote] = useState("Use Left and Right arrows to navigate");

  return (
    <div className="flex flex-col items-start gap-3">
      <Toolbar aria-label="Text formatting">
        <ToolbarGroup aria-label="History">
          <ToolbarButton aria-label="Undo" onClick={() => setNote("Undo")}>
            <Undo2 aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton aria-label="Redo" disabled onClick={() => setNote("Redo")}>
            <Redo2 aria-hidden="true" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarSeparator />

        <ToggleGroup
          multiple
          defaultValue={["bold"]}
          size="sm"
          variant="ghost"
          aria-label="Style"
          className="border-0 bg-transparent p-0"
          onValueChange={(values) => setNote(`Styles: ${values.join(", ") || "none"}`)}
          sound
        >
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

        <ToggleGroup
          defaultValue={["left"]}
          deselectable={false}
          size="sm"
          variant="ghost"
          aria-label="Alignment"
          className="border-0 bg-transparent p-0"
          onValueChange={([align]) => setNote(`Align: ${align ?? "left"}`)}
          sound
        >
          <Toggle value="left" aria-label="Align left">
            <ToggleIcon>
              <AlignLeft />
            </ToggleIcon>
          </Toggle>
          <Toggle value="center" aria-label="Align center">
            <ToggleIcon>
              <AlignCenter />
            </ToggleIcon>
          </Toggle>
          <Toggle value="right" aria-label="Align right">
            <ToggleIcon>
              <AlignRight />
            </ToggleIcon>
          </Toggle>
        </ToggleGroup>

        {/* Where the row wraps, the link starts the next line and needs no divider. */}
        <ToolbarSeparator className="max-sm:hidden" />

        <ToolbarLink
          href="#markdown-guide"
          onClick={(event) => {
            event.preventDefault();
            setNote("Opened formatting guide");
          }}
        >
          <Link2 className="size-3.5" aria-hidden="true" />
          <span>Guide</span>
        </ToolbarLink>
      </Toolbar>

      <span className="text-xs text-muted-foreground" aria-live="polite">
        {note}
      </span>
    </div>
  );
}
