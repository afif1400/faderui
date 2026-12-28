"use client";

import { Label } from "@/components/ui/label";
import { Radio, RadioGroup } from "@/components/ui/radio";

export function RadioCell() {
  return (
    <RadioGroup defaultValue="week" aria-label="How often" sound className="flex flex-col gap-3.5">
      {[
        ["day", "Every day"],
        ["week", "Once a week"],
        ["never", "Never"],
      ].map(([value, label]) => (
        <Label key={value} className="flex cursor-pointer items-center gap-3 text-sm">
          <Radio value={value} />
          {label}
        </Label>
      ))}
    </RadioGroup>
  );
}
