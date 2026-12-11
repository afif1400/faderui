"use client";

import { useState } from "react";
import {
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  type DatePickerValue,
} from "@/components/ui/date-picker";
import { Field, FieldLabel } from "@/components/ui/field";

export function DatePickerPreview() {
  const [rangeAnchor, setRangeAnchor] = useState<HTMLDivElement | null>(null);
  const [range, setRange] = useState<DatePickerValue>(["2026-10-12", "2026-10-16"]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Field name="dueDate">
        <FieldLabel>Due date</FieldLabel>
        <DatePicker defaultValue="2026-10-16" today="2026-10-16" sound>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <DatePickerInput className="pr-8" />
              <DatePickerClear className="absolute top-1/2 right-1.5 -translate-y-1/2" />
            </div>
            <DatePickerTrigger />
          </div>
          <DatePickerHint>{(state) => `Format: ${state.placeholder}`}</DatePickerHint>
          <DatePickerContent />
        </DatePicker>
      </Field>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground">Trip dates</span>
        <DatePicker
          mode="range"
          months={2}
          monthFormat="short"
          today="2026-10-16"
          value={range}
          onValueChange={setRange}
          sound
        >
          <div ref={setRangeAnchor} className="flex items-center gap-1.5">
            <DatePickerInput aria-label="Check in" placeholder="Check in" />
            <span className="text-xs text-muted-foreground select-none" aria-hidden="true">
              –
            </span>
            <DatePickerInput end aria-label="Check out" placeholder="Check out" />
            <DatePickerTrigger />
          </div>
          <DatePickerContent anchor={rangeAnchor}>
            <CalendarHeader>
              <CalendarPrevious />
              <CalendarHeading />
              <CalendarNext />
            </CalendarHeader>
            <div className="flex flex-wrap items-start gap-4">
              <CalendarGrid offset={0} />
              <CalendarGrid offset={1} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
              <DatePickerPreset value={["2026-10-10", "2026-10-16"]}>Last 7 days</DatePickerPreset>
              <DatePickerPreset value={["2026-10-01", "2026-10-31"]}>This month</DatePickerPreset>
            </div>
          </DatePickerContent>
        </DatePicker>
      </div>
    </div>
  );
}
