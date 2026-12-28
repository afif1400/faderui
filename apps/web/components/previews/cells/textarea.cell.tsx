"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

export function TextareaCell() {
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Note</FieldLabel>
      <Textarea autoResize defaultValue="All checks passed. We can ship on Friday." />
    </Field>
  );
}
