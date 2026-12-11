"use client";

import { DateInput } from "@/components/ui/date-input";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

export function DateInputPreview() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-5">
      <Field name="startDate">
        <FieldLabel>Launch date</FieldLabel>
        <DateInput defaultValue="2026-10-16" min="2026-01-01" max="2026-12-31" />
        <FieldDescription>Type digits or use Arrow keys on each segment.</FieldDescription>
        <FieldError />
      </Field>

      <Field name="departure">
        <FieldLabel>Departure (date &amp; time)</FieldLabel>
        <DateInput granularity="minute" defaultValue="2026-10-16T14:30" />
      </Field>
    </div>
  );
}
