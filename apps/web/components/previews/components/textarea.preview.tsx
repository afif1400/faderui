"use client";

import { useState } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

const MAX_LENGTH = 160;

export function TextareaPreview() {
  const [note, setNote] = useState(
    "Release checklist is green. Ready to ship once QA signs off.",
  );

  return (
    <div className="w-full max-w-sm">
      <Field name="release-note">
        <FieldLabel>Release note</FieldLabel>
        <Textarea
          autoResize
          value={note}
          onValueChange={setNote}
          maxLength={MAX_LENGTH}
          placeholder="Summarize what changed in this build..."
        />
        <FieldDescription>
          {note.length} / {MAX_LENGTH} characters. Grows automatically as you type.
        </FieldDescription>
      </Field>
    </div>
  );
}
