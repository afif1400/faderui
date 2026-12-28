"use client";

import { DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger } from "@/components/ui/date-picker";
import { Field, FieldLabel } from "@/components/ui/field";

export function DatePickerCell() {
  return (
    <Field className="w-full max-w-60">
      <FieldLabel>Due date</FieldLabel>
      <DatePicker defaultValue="2026-10-16" today="2026-10-16" sound>
        <div className="flex items-center gap-1.5">
          <DatePickerInput className="flex-1" />
          <DatePickerTrigger />
        </div>
        <DatePickerContent />
      </DatePicker>
    </Field>
  );
}
