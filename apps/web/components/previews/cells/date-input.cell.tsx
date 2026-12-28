"use client";

import { DateInput } from "@/components/ui/date-input";
import { Field, FieldLabel } from "@/components/ui/field";

export function DateInputCell() {
  return (
    <Field className="w-full max-w-52">
      <FieldLabel>Launch date</FieldLabel>
      <DateInput defaultValue="2026-10-16" />
    </Field>
  );
}
