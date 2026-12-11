"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";

export function SegmentedControlPreview() {
  return (
    <div className="flex flex-col gap-4">
      <Field>
        <FieldLabel>Density</FieldLabel>
        <SegmentedControl defaultValue="comfortable" sound>
          <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
          <SegmentedControlItem value="comfortable">Comfortable</SegmentedControlItem>
          <SegmentedControlItem value="spacious">Spacious</SegmentedControlItem>
        </SegmentedControl>
      </Field>
    </div>
  );
}
