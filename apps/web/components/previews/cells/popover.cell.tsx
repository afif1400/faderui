"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popup, Still } from "./still";

export function PopoverCell() {
  return (
    <Still className="w-full max-w-60 gap-3">
      <Button variant="outline" className="border-border-strong bg-surface-2">
        <Share2 className="size-4" />
        Share
      </Button>
      <Popup className="relative p-4">
        <span className="absolute -top-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-t border-l border-border bg-popover" />
        <p className="text-sm font-semibold">Anyone with the link</p>
        <div className="mt-2.5 flex items-center gap-2">
          <span className="flex h-8 min-w-0 flex-1 items-center rounded-full border border-border bg-background px-3 text-xs text-muted-foreground">example.com/a7</span>
          <Button size="sm">Copy</Button>
        </div>
      </Popup>
    </Still>
  );
}
