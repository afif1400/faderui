"use client";

import {
  Timeline as UiTimeline,
  TimelineConnector as UiTimelineConnector,
  TimelineDescription as UiTimelineDescription,
  TimelineItem as UiTimelineItem,
  TimelineMarker as UiTimelineMarker,
  TimelineTime as UiTimelineTime,
  TimelineTitle as UiTimelineTitle,
} from "@ui-sdk/react/timeline";
import { Check } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export type TimelineOrientation = "vertical" | "horizontal";
export type TimelineStatus = "complete" | "current" | "upcoming";

export type TimelineProps = Omit<
  ComponentProps<typeof UiTimeline>,
  "controller" | "debug" | "orientation"
> & {
  /** Axis along which timeline events flow and arrow keys navigate. Default: "vertical" */
  orientation?: TimelineOrientation;
};

/**
 * Chronological event list isolating UI SDK's experimental timeline primitive behind stable Fader UI props.
 * Supports vertical and horizontal layouts, status markers, connecting lines, and roving arrow-key focus.
 */
export function Timeline({
  orientation = "vertical",
  className,
  ...props
}: TimelineProps) {
  return (
    <UiTimeline
      {...props}
      orientation={orientation}
      className={withClasses(
        className,
        "flex w-full flex-col",
        "data-[orientation=horizontal]:grid data-[orientation=horizontal]:grid-flow-col data-[orientation=horizontal]:auto-cols-fr data-[orientation=horizontal]:items-start",
      )}
    />
  );
}

export type TimelineItemProps = Omit<ComponentProps<typeof UiTimelineItem>, "status"> & {
  /** Progress status of this event, setting `aria-current="step"` when `"current"`. */
  status?: TimelineStatus;
};

/** Single dated event inside `Timeline` participating in roving focus. */
export function TimelineItem({ status, className, ...props }: TimelineItemProps) {
  return (
    <UiTimelineItem
      {...props}
      status={status}
      className={withClasses(
        className,
        "group/timeline-item relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3.5 pb-6 last:pb-0 data-[last]:pb-0 rounded-lg outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        "data-[orientation=horizontal]:grid-cols-1 data-[orientation=horizontal]:gap-x-0 data-[orientation=horizontal]:gap-y-1.5 data-[orientation=horizontal]:pb-0 data-[orientation=horizontal]:pr-5 data-[orientation=horizontal]:last:pr-0 data-[orientation=horizontal]:data-[last]:pr-0",
      )}
    />
  );
}

export type TimelineMarkerProps = ComponentProps<typeof UiTimelineMarker>;

/** Visual status node placed on the timeline track; hidden from assistive technology. */
export function TimelineMarker({ className, children, ...props }: TimelineMarkerProps) {
  return (
    <UiTimelineMarker
      {...props}
      className={withClasses(
        className,
        "col-start-1 row-start-1 z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface-2 text-muted-foreground",
        "transition-[background-color,border-color,color,box-shadow] duration-200 ease-[var(--ease-fader-out)] motion-reduce:transition-none",
        "data-[complete]:border-success data-[complete]:bg-success/15 data-[complete]:text-success",
        "data-[current]:border-fader-accent data-[current]:bg-fader-accent data-[current]:text-fader-accent-foreground data-[current]:ring-4 data-[current]:ring-fader-accent/20",
        "data-[upcoming]:border-border-strong data-[upcoming]:bg-card data-[upcoming]:text-muted-foreground",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : state.status === "complete" ? (
          <Check aria-hidden="true" className="size-3.5" strokeWidth={2.25} />
        ) : state.status === "current" ? (
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
        ) : (
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              state.status === "upcoming" ? "border border-border-strong bg-transparent" : "bg-muted-foreground/70",
            )}
          />
        )
      }
    </UiTimelineMarker>
  );
}

export type TimelineConnectorProps = ComponentProps<typeof UiTimelineConnector>;

/** Connecting rail drawn from this event's marker toward the next event. */
export function TimelineConnector({ className, ...props }: TimelineConnectorProps) {
  return (
    <UiTimelineConnector
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute left-3 top-7 bottom-0.5 w-px -translate-x-1/2 bg-border",
        "group-last/timeline-item:hidden group-data-[last]/timeline-item:hidden",
        "data-[orientation=horizontal]:left-7 data-[orientation=horizontal]:right-1 data-[orientation=horizontal]:top-3.5 data-[orientation=horizontal]:bottom-auto data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-auto data-[orientation=horizontal]:translate-x-0 data-[orientation=horizontal]:-translate-y-1/2",
        "data-[complete]:bg-success/60",
        "data-[current]:bg-linear-to-b data-[current]:from-fader-accent data-[current]:to-border data-[orientation=horizontal]:data-[current]:bg-linear-to-r",
      )}
    />
  );
}

export type TimelineContentProps = ComponentProps<"div">;

/** Optional wrapper aligning title, timestamp, and description beside or below the marker. */
export function TimelineContent({ className, ...props }: TimelineContentProps) {
  return (
    <div
      data-slot="timeline-content"
      {...props}
      className={cn(
        "col-start-2 flex min-w-0 flex-col gap-1",
        "group-data-[orientation=horizontal]/timeline-item:col-start-1",
        className,
      )}
    />
  );
}

export type TimelineTitleProps = ComponentProps<typeof UiTimelineTitle>;

/** Primary event heading used as the accessible name for its `TimelineItem`. */
export function TimelineTitle({ className, ...props }: TimelineTitleProps) {
  return (
    <UiTimelineTitle
      {...props}
      className={withClasses(
        className,
        "col-start-2 text-sm font-medium leading-snug text-foreground",
        "data-[orientation=horizontal]:col-start-1",
        "data-[upcoming]:text-muted-foreground",
      )}
    />
  );
}

export type TimelineTimeProps = ComponentProps<typeof UiTimelineTime>;

/** Semantic `<time>` timestamp describing when its `TimelineItem` occurred. */
export function TimelineTime({ className, ...props }: TimelineTimeProps) {
  return (
    <UiTimelineTime
      {...props}
      className={withClasses(
        className,
        "col-start-2 text-xs tabular-nums text-muted-foreground",
        "data-[orientation=horizontal]:col-start-1",
      )}
    />
  );
}

export type TimelineDescriptionProps = ComponentProps<typeof UiTimelineDescription>;

/** Supporting body copy describing the `TimelineItem`. */
export function TimelineDescription({ className, ...props }: TimelineDescriptionProps) {
  return (
    <UiTimelineDescription
      {...props}
      className={withClasses(
        className,
        "col-start-2 text-sm leading-relaxed text-muted-foreground",
        "data-[orientation=horizontal]:col-start-1",
      )}
    />
  );
}
