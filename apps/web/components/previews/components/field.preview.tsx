"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FieldPreview() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <form
      className="w-full max-w-xs space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <FieldSet>
        <FieldLegend>Workspace handle</FieldLegend>
        <FieldGroup>
          <Field name="handle">
            <FieldLabel required>Handle</FieldLabel>
            <Input
              required
              pattern="[a-z0-9-]+"
              placeholder="studio-fader"
              onValueChange={() => setSubmitted(false)}
            />
            <FieldDescription>Lowercase letters, numbers, and hyphens.</FieldDescription>
            <FieldError match="valueMissing">Enter a workspace handle.</FieldError>
            <FieldError match="patternMismatch">Use lowercase letters, numbers, or hyphens.</FieldError>
          </Field>
        </FieldGroup>
      </FieldSet>
      <div className="flex items-center justify-between gap-2">
        <Button type="submit" size="sm">
          Continue
        </Button>
        {submitted ? (
          <span className="text-xs font-medium text-success">Handle saved</span>
        ) : null}
      </div>
    </form>
  );
}
