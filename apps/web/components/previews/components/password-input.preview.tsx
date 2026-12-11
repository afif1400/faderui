"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@/components/ui/password-input";

export function PasswordInputPreview() {
  return (
    <div className="w-full max-w-xs">
      <Field name="password">
        <FieldLabel>Password</FieldLabel>
        <PasswordInput defaultValue="maple-orbit-42" sound>
          <PasswordInputControl placeholder="Enter your password" />
          <PasswordInputToggle />
        </PasswordInput>
        <FieldDescription>
          Toggle visibility without losing your caret position.
        </FieldDescription>
      </Field>
    </div>
  );
}
