"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input, InputClear, InputGroup } from "@/components/ui/input";

export function InputPreview() {
  return (
    <div className="w-full max-w-xs">
      <Field name="website">
        <FieldLabel>Project URL</FieldLabel>
        <InputGroup>
          <span className="select-none text-xs text-muted-foreground">https://</span>
          <Input placeholder="example.com" defaultValue="example.com" />
          <InputClear />
        </InputGroup>
        <FieldDescription>Press Escape or Clear to reset the field.</FieldDescription>
      </Field>
    </div>
  );
}
