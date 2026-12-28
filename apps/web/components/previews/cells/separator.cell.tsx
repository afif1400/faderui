"use client";

import { Separator } from "@/components/ui/separator";

export function SeparatorCell() {
  return (
    <div className="w-full max-w-52 text-sm">
      <p className="font-medium">Fader UI</p>
      <Separator className="my-3" />
      <div className="flex h-5 items-center gap-3.5 text-muted-foreground">
        Docs
        <Separator orientation="vertical" />
        Themes
        <Separator orientation="vertical" />
        Sounds
      </div>
    </div>
  );
}
