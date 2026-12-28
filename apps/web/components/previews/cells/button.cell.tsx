"use client";

import { Share2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ButtonCell() {
  return (
    <div className="flex items-center gap-2.5">
      <Button sound>Publish</Button>
      <Button variant="outline" sound>
        <Share2 aria-hidden="true" className="size-4" />
        Share
      </Button>
      <Button variant="destructive" size="icon" aria-label="Delete">
        <Trash2 aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
