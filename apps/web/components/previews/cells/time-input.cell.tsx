"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { TimeInput } from "@/components/ui/time-input";

export function TimeInputCell() {
  return (
    <Field className="w-full max-w-44">
      <FieldLabel>Starts at</FieldLabel>
      <TimeInput hourCycle={12} defaultValue="09:30" />
    </Field>
  );
}
