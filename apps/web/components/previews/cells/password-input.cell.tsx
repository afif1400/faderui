"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input";

export function PasswordInputCell() {
  return (
    <Field className="w-full max-w-60">
      <FieldLabel>Password</FieldLabel>
      <PasswordInput defaultValue="maple-orbit-42" sound>
        <PasswordInputControl />
        <PasswordInputToggle />
      </PasswordInput>
    </Field>
  );
}
