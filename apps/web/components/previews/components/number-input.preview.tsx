"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from "@/components/ui/number-input";

export function NumberInputPreview() {
  return (
    <div className="w-full max-w-xs">
      <Field name="seats">
        <NumberInput defaultValue={4} min={1} max={24} sound>
          <NumberInputScrubArea pixelsPerStep={6}>
            <FieldLabel>Team seats</FieldLabel>
            <NumberInputScrubAreaCursor />
          </NumberInputScrubArea>
          <NumberInputGroup>
            <NumberInputDecrement />
            <NumberInputControl />
            <NumberInputIncrement />
          </NumberInputGroup>
        </NumberInput>
        <FieldDescription>
          Drag the label, use Arrow keys, or hold a step button.
        </FieldDescription>
      </Field>
    </div>
  );
}
