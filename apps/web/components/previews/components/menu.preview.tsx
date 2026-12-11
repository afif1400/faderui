"use client";

import { Copy, Download, FolderInput, MoreHorizontal, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/ui/menu";

export function MenuPreview() {
  const [lastAction, setLastAction] = useState("Ready");

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Menu sound onAction={(value) => setLastAction(`Ran ${value}`)}>
        <MenuTrigger>
          <MoreHorizontal className="size-4" aria-hidden="true" />
          Actions
        </MenuTrigger>
        <MenuContent align="start">
          <MenuGroup>
            <MenuGroupLabel>Document</MenuGroupLabel>
            <MenuItem value="duplicate" shortcut="mod+d">
              <MenuItemIcon>
                <Copy />
              </MenuItemIcon>
              Duplicate
            </MenuItem>
            <MenuItem value="export" shortcut="mod+e">
              <MenuItemIcon>
                <Download />
              </MenuItemIcon>
              Export
            </MenuItem>
            <MenuSub>
              <MenuSubTrigger>
                <MenuItemIcon>
                  <Share2 />
                </MenuItemIcon>
                Share
              </MenuSubTrigger>
              <MenuSubContent>
                <MenuItem value="copy-link">Copy link</MenuItem>
                <MenuItem value="invite-team">Invite team</MenuItem>
              </MenuSubContent>
            </MenuSub>
          </MenuGroup>
          <MenuSeparator />
          <MenuCheckboxItem value="word-wrap" defaultChecked>
            <MenuItemIndicator keepMounted />
            Word wrap
          </MenuCheckboxItem>
          <MenuSeparator />
          <MenuRadioGroup name="density" defaultValue="comfortable">
            <MenuGroupLabel>Density</MenuGroupLabel>
            <MenuRadioItem value="compact">
              <MenuItemIndicator variant="dot" />
              Compact
            </MenuRadioItem>
            <MenuRadioItem value="comfortable">
              <MenuItemIndicator variant="dot" />
              Comfortable
            </MenuRadioItem>
          </MenuRadioGroup>
          <MenuSeparator />
          <MenuItem value="delete" destructive shortcut="mod+backspace">
            <MenuItemIcon>
              <Trash2 />
            </MenuItemIcon>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>

      <Menu sound onAction={(value) => setLastAction(`Context: ${value}`)}>
        <MenuContextTrigger
          tabIndex={0}
          className="flex h-20 w-56 cursor-context-menu flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-2/60 px-4 text-center text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          <span className="font-medium text-foreground">Right-click area</span>
          <span>or focus and press Shift+F10</span>
        </MenuContextTrigger>
        <MenuContent>
          <MenuItem value="move">
            <MenuItemIcon>
              <FolderInput />
            </MenuItemIcon>
            Move to folder
          </MenuItem>
          <MenuItem value="copy-path" shortcut="mod+shift+c">
            Copy path
          </MenuItem>
          <MenuSeparator />
          <MenuItem value="archive" destructive>
            Archive
          </MenuItem>
        </MenuContent>
      </Menu>

      <span className="text-xs text-muted-foreground" aria-live="polite">
        {lastAction}
      </span>
    </div>
  );
}
