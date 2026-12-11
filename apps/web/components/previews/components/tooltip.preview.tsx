"use client";

import { Bookmark, Copy, Share2 } from "lucide-react";
import {
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipProvider,
  TooltipShortcut,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const ACTIONS = [
  { label: "Save bookmark", shortcut: "mod+d", icon: Bookmark },
  { label: "Copy link", shortcut: "mod+c", icon: Copy },
  { label: "Share view", shortcut: "mod+shift+s", icon: Share2 },
] as const;

export function TooltipPreview() {
  return (
    <TooltipProvider delay={250}>
      <fieldset className="flex items-center gap-2 border-0 p-0">
        <legend className="sr-only">Document actions</legend>
        {ACTIONS.map(({ label, shortcut, icon: Icon }) => (
          <Tooltip key={label} shortcut={shortcut}>
            <TooltipTrigger aria-label={label} className="size-9 px-0">
              <Icon className="size-4" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={8}>
              <TooltipArrow />
              <span>{label}</span>
              <TooltipShortcut />
            </TooltipContent>
          </Tooltip>
        ))}
      </fieldset>
    </TooltipProvider>
  );
}
