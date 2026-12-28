"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Input, InputClear, InputGroup } from "@/components/ui/input";

export function InputCell() {
  return (
    <Field className="w-full max-w-60">
      <FieldLabel>Website</FieldLabel>
      <InputGroup>
        <span className="text-sm text-muted-foreground select-none">https://</span>
        <Input defaultValue="acme.dev" />
        <InputClear />
      </InputGroup>
    </Field>
  );
}
