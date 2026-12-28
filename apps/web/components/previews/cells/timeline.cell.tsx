"use client";

import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@/components/ui/timeline";

export function TimelineCell() {
  return (
    <Timeline aria-label="Release" className="w-fit">
      {(
        [
          ["Build", "09:10", "complete"],
          ["Checks", "09:14", "complete"],
          ["Going live", "Now", "current"],
        ] as const
      ).map(([title, time, status]) => (
        <TimelineItem key={title} value={title} status={status}>
          <TimelineMarker />
          <TimelineConnector />
          <TimelineContent>
            <div className="flex w-44 items-baseline justify-between gap-2">
              <TimelineTitle>{title}</TimelineTitle>
              <TimelineTime dateTime="2026-12-10T09:10">{time}</TimelineTime>
            </div>
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
