"use client";

import { Calendar } from "@/components/ui/calendar";

export function CalendarCell() {
  return <Calendar mode="range" defaultValue={["2026-10-06", "2026-10-09"]} defaultMonth="2026-10" today="2026-10-16" sound className="border-0 bg-transparent p-0 shadow-none" />;
}
