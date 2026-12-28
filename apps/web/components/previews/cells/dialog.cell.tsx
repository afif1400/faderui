"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Still } from "./still";

const PANEL = "w-full rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_20px_50px_-16px_rgb(0_0_0/0.28)]";

export function DialogCell() {
  return (
    <Still>
      <div className={`${PANEL} relative`}>
        <X className="absolute top-5 right-5 size-4 text-muted-foreground" />
        <p className="font-semibold tracking-tight">Rename the project</p>
        <div className="mt-3.5 flex h-9 items-center rounded-full border border-border bg-background px-4 text-sm">Autumn release</div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline">Cancel</Button>
          <Button>Save</Button>
        </div>
      </div>
    </Still>
  );
}
