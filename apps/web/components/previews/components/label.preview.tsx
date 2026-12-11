"use client";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function LabelPreview() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-6">
        <Label htmlFor="label-preview-motion" required>
          Reduce motion cues
        </Label>
        <Switch id="label-preview-motion" defaultChecked />
      </div>
      <div className="flex items-center justify-between gap-6">
        <Label htmlFor="label-preview-sound" size="sm">
          Tactile sound feedback
        </Label>
        <Switch id="label-preview-sound" size="sm" />
      </div>
    </div>
  );
}
