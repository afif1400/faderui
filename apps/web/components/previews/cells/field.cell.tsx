"use client";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FieldCell() {
  return (
    <Field className="w-full max-w-60" invalid>
      <FieldLabel required>Handle</FieldLabel>
      <Input defaultValue="Studio Fader" />
      <FieldError>Use small letters and hyphens.</FieldError>
    </Field>
  );
}
