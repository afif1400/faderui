"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function LabelCell() {
  return (
    <div className="flex items-center gap-3">
      <Checkbox id="specimen-terms" defaultChecked sound />
      <Label htmlFor="specimen-terms" required className="text-[15px]">
        Accept the terms
      </Label>
    </div>
  );
}
