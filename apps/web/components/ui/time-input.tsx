"use client";

import {
  createTimeInputController,
  type HourCycle,
  type TimeInputChangeOptions,
  type TimeInputController,
  type TimeInputGranularity,
  type TimeInputSegmentData,
  type TimeInputSegmentState,
  type TimeInputSegmentType,
  type TimeInputState,
  type TimeInputValueChangeReason,
  TimeInput as UiTimeInput,
  TimeInputSegment as UiTimeInputSegment,
} from "@ui-sdk/react/time-input";
import { type ComponentProps, createContext, useContext } from "react";
import { useLocale, useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createTimeInputController };
export type {
  HourCycle,
  TimeInputChangeOptions,
  TimeInputController,
  TimeInputGranularity,
  TimeInputSegmentData,
  TimeInputSegmentState,
  TimeInputSegmentType,
  TimeInputState,
  TimeInputValueChangeReason,
};

/** The names `TimeInput` segments get in English. UI SDK builds them for the input's locale, so these are a reference for `labels`, not a fallback. */
export const timeInputMessages = {
  hour: "hour",
  minute: "minute",
  second: "second",
  dayPeriod: "AM/PM",
};

export type TimeInputSize = "sm" | "md" | "lg";

// Each segment adds 2 px of its own padding, so the root pads 2 px less than Input and the
// first digit lines up with an Input's text, clear of the pill's curve.
const ROOT_SIZE_CLASSES: Record<TimeInputSize, string> = {
  sm: "h-8 px-3 text-xs rounded-full",
  md: "h-9 px-3.5 text-sm rounded-full",
  lg: "h-11 px-4.5 text-sm rounded-full",
};

// An unset message reads as an empty string here, so a label equal to the English default still
// counts as set. Unset segments keep the name UI SDK builds for the input's locale.
const UNSET_MESSAGES: typeof timeInputMessages = {
  hour: "",
  minute: "",
  second: "",
  dayPeriod: "",
};

type TimeInputSegmentKey = keyof typeof timeInputMessages;

function isTimeSegmentMessageKey(type: TimeInputSegmentType): type is TimeInputSegmentKey {
  return type === "hour" || type === "minute" || type === "second" || type === "dayPeriod";
}

type TimeInputLabelsContextValue = Partial<typeof timeInputMessages> | undefined;

const TimeInputLabelsContext = createContext<TimeInputLabelsContextValue>(undefined);

export type TimeInputProps = Omit<ComponentProps<typeof UiTimeInput>, "size"> & {
  /** Control height and text density. Default: "md" */
  size?: TimeInputSize;
  /** Accessible label overrides for the hour, minute, second, and AM/PM segments. A segment left out is named in the input's locale, like `hour` in English or `Stunde` in German. */
  labels?: Partial<typeof timeInputMessages>;
};

/**
 * Segmented accessible time input built on `@ui-sdk/react/time-input`.
 * Supports 12-hour and 24-hour clocks, optional seconds, keyboard stepping, and min/max validation.
 */
export function TimeInput({
  size = "md",
  value: controlledValue,
  defaultValue,
  locale,
  labels,
  className,
  children,
  ...props
}: TimeInputProps) {
  const { locale: providerLocale } = useLocale();

  return (
    <TimeInputLabelsContext.Provider value={labels}>
      <UiTimeInput
        {...props}
        locale={locale ?? providerLocale}
        value={controlledValue}
        defaultValue={controlledValue === undefined ? defaultValue : undefined}
        className={withClasses(
          className,
          "inline-flex w-full min-w-0 items-center border border-border bg-card pointer-coarse:text-base text-foreground shadow-xs outline-none",
          "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
          "hover:border-border-strong focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
          "data-[invalid]:border-destructive data-[invalid]:focus-within:ring-destructive/25",
          "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
          "data-[readonly]:bg-surface-2/60",
          ROOT_SIZE_CLASSES[size],
        )}
      >
        {children ??
          (({ segments }) =>
            segments.map((segment) => (
              <TimeInputSegment key={segment.key} segment={segment} />
            )))}
      </UiTimeInput>
    </TimeInputLabelsContext.Provider>
  );
}

export type TimeInputSegmentProps = ComponentProps<typeof UiTimeInputSegment> & {
  /** Accessible label overrides for this time segment, used in place of the ones on `TimeInput`. */
  labels?: Partial<typeof timeInputMessages>;
};

/** Individual editable spinbutton or literal separator rendered inside `TimeInput`. */
export function TimeInputSegment({
  segment,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: TimeInputSegmentProps) {
  const inheritedLabels = useContext(TimeInputLabelsContext);
  const t = useMessages("time-input", UNSET_MESSAGES, labels ?? inheritedLabels);

  let resolvedAriaLabel = ariaLabel;
  if (
    resolvedAriaLabel === undefined &&
    segment.editable &&
    isTimeSegmentMessageKey(segment.type)
  ) {
    resolvedAriaLabel = t(segment.type) || undefined;
  }

  return (
    <UiTimeInputSegment
      {...props}
      segment={segment}
      aria-label={resolvedAriaLabel}
      className={withClasses(
        className,
        segment.editable
          ? cn(
              "box-content rounded px-0.5 py-0.5 text-center font-mono tabular-nums text-foreground outline-none",
              "transition-[background-color,color] duration-100 ease-[var(--ease-fader-out)]",
              "focus-visible:bg-fader-accent/15 focus-visible:text-foreground",
              "data-[empty]:text-muted-foreground/70",
              "data-[disabled]:cursor-not-allowed",
              segment.type === "dayPeriod" ? "w-[3.4ch] font-sans font-medium" : "w-[2.4ch]",
            )
          : "select-none px-0.5 text-muted-foreground/75",
      )}
    />
  );
}
