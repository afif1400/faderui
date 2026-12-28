"use client";

import { Trash2 } from "lucide-react";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";

export function HoldToConfirmCell() {
  return (
    <HoldToConfirm durationMs={900} sound>
      <Trash2 className="size-4" aria-hidden="true" />
      <span>Hold to delete</span>
    </HoldToConfirm>
  );
}
