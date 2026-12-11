"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Rating } from "@/components/ui/rating";

export function RatingPreview() {
  return (
    <div className="flex flex-col gap-4">
      <Field>
        <FieldLabel>Motion polish</FieldLabel>
        <Rating defaultValue={4} step={0.5} deselectable sound />
        <FieldDescription>Supports half-star selection and keyboard arrows.</FieldDescription>
      </Field>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Rating value={4.3} readOnly size="sm" tone="warning" />
        <span className="tabular-nums">4.3 average</span>
      </div>
    </div>
  );
}
