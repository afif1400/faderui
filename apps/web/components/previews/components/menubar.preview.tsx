"use client";

import { useState } from "react";
import {
  Menu,
  Menubar,
  MenuCheckboxItem,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/ui/menubar";

export function MenubarPreview() {
  const [status, setStatus] = useState("Select a command");

  return (
    <div className="flex flex-col items-start gap-3">
      <Menubar aria-label="Workspace">
        <Menu sound onAction={(value) => setStatus(`File: ${value}`)}>
          <MenuTrigger>File</MenuTrigger>
          <MenuContent>
            <MenuItem value="new-file" shortcut="mod+n">
              New file
            </MenuItem>
            <MenuItem value="open" shortcut="mod+o">
              Open...
            </MenuItem>
            <MenuSub>
              <MenuSubTrigger>Open recent</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem value="motion-spec">motion-spec.md</MenuItem>
                <MenuItem value="tokens-css">tokens.css</MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuItem value="save" shortcut="mod+s">
              Save
            </MenuItem>
          </MenuContent>
        </Menu>

        <Menu sound onAction={(value) => setStatus(`Edit: ${value}`)}>
          <MenuTrigger>Edit</MenuTrigger>
          <MenuContent>
            <MenuItem value="undo" shortcut="mod+z" disabled>
              Undo
            </MenuItem>
            <MenuItem value="redo" shortcut="mod+shift+z">
              Redo
            </MenuItem>
            <MenuSeparator />
            <MenuItem value="cut" shortcut="mod+x">
              Cut
            </MenuItem>
            <MenuItem value="copy" shortcut="mod+c">
              Copy
            </MenuItem>
            <MenuItem value="paste" shortcut="mod+v">
              Paste
            </MenuItem>
          </MenuContent>
        </Menu>

        <Menu
          sound
          onCheckedChange={(checked, details) =>
            setStatus(`${details.value}: ${checked ? "on" : "off"}`)
          }
          onValueChange={(value) => setStatus(`Zoom: ${value}`)}
        >
          <MenuTrigger>View</MenuTrigger>
          <MenuContent>
            <MenuCheckboxItem value="grid" defaultChecked>
              <MenuItemIndicator keepMounted />
              Show pixel grid
            </MenuCheckboxItem>
            <MenuCheckboxItem value="rulers">
              <MenuItemIndicator keepMounted />
              Show rulers
            </MenuCheckboxItem>
            <MenuSeparator />
            <MenuRadioGroup name="zoom" defaultValue="100%">
              <MenuGroupLabel>Zoom</MenuGroupLabel>
              <MenuRadioItem value="75%">
                <MenuItemIndicator variant="dot" />
                75%
              </MenuRadioItem>
              <MenuRadioItem value="100%">
                <MenuItemIndicator variant="dot" />
                100%
              </MenuRadioItem>
              <MenuRadioItem value="150%">
                <MenuItemIndicator variant="dot" />
                150%
              </MenuRadioItem>
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </Menubar>

      <span className="text-xs text-muted-foreground" aria-live="polite">
        {status}
      </span>
    </div>
  );
}
