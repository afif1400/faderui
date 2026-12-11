"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { TimeInput } from "@/components/ui/time-input";

export function TimeInputPreview() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-5">
      <Field name="meeting">
        <FieldLabel>Meeting time (12-hour)</FieldLabel>
        <TimeInput hourCycle={12} defaultValue="09:30" />
        <FieldDescription>Type A or P in the last segment to toggle AM/PM.</FieldDescription>
      </Field>

      <Field name="window">
        <FieldLabel>Maintenance window (24-hour with seconds)</FieldLabel>
        <TimeInput hourCycle={24} granularity="second" defaultValue="18:45:30" />
      </Field>
    </div>
  );
}
