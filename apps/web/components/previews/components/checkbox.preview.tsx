"use client";

import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const CHANNELS = [
  { value: "releases", label: "Release notes" },
  { value: "security", label: "Security advisories" },
  { value: "digests", label: "Weekly digests" },
] as const;

export function CheckboxPreview() {
  return (
    <div className="w-full max-w-xs rounded-xl border border-border bg-card p-4 shadow-xs">
      <CheckboxGroup
        aria-label="Notification channels"
        defaultValue={["releases", "security"]}
        allValues={CHANNELS.map((item) => item.value)}
      >
        <Label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
          <Checkbox parent sound />
          <span>Select all channels</span>
        </Label>
        <div className="ml-6 flex flex-col gap-2 border-l border-border pl-3.5">
          {CHANNELS.map((item) => (
            <Label
              key={item.value}
              className="flex cursor-pointer items-center gap-2.5 text-sm font-normal text-muted-foreground hover:text-foreground"
            >
              <Checkbox value={item.value} sound />
              <span>{item.label}</span>
            </Label>
          ))}
        </div>
      </CheckboxGroup>
    </div>
  );
}
