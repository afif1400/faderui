"use client";

import { Button } from "@/components/ui/button";
import { Still } from "./still";

const PANEL = "w-full rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_20px_50px_-16px_rgb(0_0_0/0.28)]";

export function AlertDialogCell() {
  return (
    <Still>
      <div className={PANEL}>
        <p className="font-semibold tracking-tight">Delete this project?</p>
        <p className="mt-1.5 text-sm text-muted-foreground">Everyone loses it, and it can't come back.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline">Keep it</Button>
          <Button variant="destructive">Delete</Button>
        </div>
      </div>
    </Still>
  );
}
