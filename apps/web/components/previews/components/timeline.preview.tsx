"use client";

import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  type TimelineStatus,
} from "@/components/ui/timeline";

const STEPS: {
  value: string;
  title: string;
  dateTime: string;
  time: string;
  description: string;
  status: TimelineStatus;
}[] = [
  {
    value: "queued",
    title: "Build queued",
    dateTime: "2026-12-10T09:10",
    time: "09:10 AM",
    description: "Source verified and dependencies restored from cache.",
    status: "complete",
  },
  {
    value: "checks",
    title: "Accessibility checks passed",
    dateTime: "2026-12-10T09:14",
    time: "09:14 AM",
    description: "Zero axe violations and full UI SDK agent coverage.",
    status: "complete",
  },
  {
    value: "deploying",
    title: "Deploying preview",
    dateTime: "2026-12-10T09:16",
    time: "In progress",
    description: "Publishing static registry payloads to edge regions.",
    status: "current",
  },
  {
    value: "live",
    title: "Ready for review",
    dateTime: "2026-12-10T09:18",
    time: "Upcoming",
    description: "Preview link will be posted once propagation finishes.",
    status: "upcoming",
  },
];

export function TimelinePreview() {
  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xs">
      <Timeline aria-label="Deployment status">
        {STEPS.map((step) => (
          <TimelineItem key={step.value} value={step.value} status={step.status}>
            <TimelineMarker />
            <TimelineConnector />
            <TimelineContent>
              <div className="flex items-baseline justify-between gap-2">
                <TimelineTitle>{step.title}</TimelineTitle>
                <TimelineTime dateTime={step.dateTime} className="shrink-0 whitespace-nowrap">{step.time}</TimelineTime>
              </div>
              <TimelineDescription>{step.description}</TimelineDescription>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </div>
  );
}
