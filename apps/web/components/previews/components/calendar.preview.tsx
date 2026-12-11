"use client";

import { useState } from "react";
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  type CalendarValue,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
} from "@/components/ui/calendar";

export function CalendarPreview() {
  const [range, setRange] = useState<CalendarValue>(["2026-10-12", "2026-10-18"]);

  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      <Calendar
        defaultValue="2026-10-16"
        defaultMonth="2026-10"
        today="2026-10-16"
        unavailable={[{ weekday: [0, 6] }]}
        sound
      >
        <CalendarHeader>
          <CalendarPrevious />
          <div className="flex items-center gap-1.5">
            <CalendarHeading className="sr-only" />
            <CalendarMonthSelect />
            <CalendarYearSelect />
          </div>
          <CalendarNext />
        </CalendarHeader>
        <CalendarGrid>
          <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
          <CalendarWeeks>{(cell) => <CalendarDay value={cell.date} />}</CalendarWeeks>
        </CalendarGrid>
      </Calendar>

      <Calendar
        mode="range"
        value={range}
        onValueChange={setRange}
        defaultMonth="2026-10"
        today="2026-10-16"
        sound
      />
    </div>
  );
}
