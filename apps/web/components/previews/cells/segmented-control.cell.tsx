"use client";

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";

export function SegmentedControlCell() {
  return (
    <SegmentedControl defaultValue="week" aria-label="Range" sound>
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
    </SegmentedControl>
  );
}
