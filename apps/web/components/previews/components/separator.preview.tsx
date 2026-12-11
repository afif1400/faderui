"use client";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export function SeparatorPreview() {
  return (
    <div className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-medium text-foreground">Motion tokens</p>
        <p className="text-xs text-muted-foreground">
          Shared spring curves and durations across components.
        </p>
      </div>
      <Separator className="my-3.5" />
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost">
          Springs
        </Button>
        <Separator orientation="vertical" className="my-1" />
        <Button size="sm" variant="ghost">
          Tokens
        </Button>
        <Separator orientation="vertical" className="my-1" />
        <Button size="sm" variant="ghost">
          Sound
        </Button>
      </div>
    </div>
  );
}
