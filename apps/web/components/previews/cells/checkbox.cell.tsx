"use client";

import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function CheckboxCell() {
  return (
    <CheckboxGroup aria-label="Emails" defaultValue={["notes", "security"]} className="flex flex-col gap-3.5">
      {[
        ["notes", "Release notes"],
        ["security", "Security news"],
        ["digest", "Weekly digest"],
      ].map(([value, label]) => (
        <Label key={value} className="flex cursor-pointer items-center gap-3 text-sm">
          <Checkbox value={value} sound />
          {label}
        </Label>
      ))}
    </CheckboxGroup>
  );
}
