"use client";

import {
  createDateInputController,
  type DateInputChangeOptions,
  type DateInputController,
  type DateInputGranularity,
  type DateInputSegmentData,
  type DateInputSegmentState,
  type DateInputSegmentType,
  type DateInputState,
  type DateInputValueChangeReason,
  type DateMatcher,
  type DateMatchers,
  type HourCycle,
  DateInput as UiDateInput,
  DateInputSegment as UiDateInputSegment,
} from "@ui-sdk/react/date-input";
import { type ComponentProps, createContext, useContext } from "react";
import { useLocale, useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createDateInputController };
export type {
  DateInputChangeOptions,
  DateInputController,
  DateInputGranularity,
  DateInputSegmentData,
  DateInputSegmentState,
  DateInputSegmentType,
  DateInputState,
  DateInputValueChangeReason,
  DateMatcher,
  DateMatchers,
  HourCycle,
};

/** English names for `DateInput` segments, to start a translation from. A segment without a label keeps the browser's name in the input's language, such as "month". */
export const dateInputMessages = {
  year: "Year",
  month: "Month",
  day: "Day",
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  dayPeriod: "AM/PM",
};

export type DateInputSize = "sm" | "md" | "lg";

// Each segment adds 2 px of its own padding, so the root pads 2 px less than Input and the
// first digit lines up with an Input's text, clear of the pill's curve.
const ROOT_SIZE_CLASSES: Record<DateInputSize, string> = {
  sm: "h-8 px-3 text-xs rounded-full",
  md: "h-9 px-3.5 text-sm rounded-full",
  lg: "h-11 px-4.5 text-sm rounded-full",
};

// An unset message reads as an empty string here, so a label equal to the English default still
// counts as set. Unset segments keep the name UI SDK builds for the input's locale.
const UNSET_MESSAGES: typeof dateInputMessages = {
  year: "",
  month: "",
  day: "",
  hour: "",
  minute: "",
  second: "",
  dayPeriod: "",
};

type DateInputSegmentKey = keyof typeof dateInputMessages;

function isSegmentMessageKey(type: DateInputSegmentType): type is DateInputSegmentKey {
  return type !== "literal";
}

type DateInputLabelsContextValue = Partial<typeof dateInputMessages> | undefined;

const DateInputLabelsContext = createContext<DateInputLabelsContextValue>(undefined);

export type DateInputProps = Omit<ComponentProps<typeof UiDateInput>, "size"> & {
  /** Control height and text density. Default: "md" */
  size?: DateInputSize;
  /** Accessible names for the segments. One you leave out is named by the browser in the input's language, in that language's own case, such as "month" or "Monat". */
  labels?: Partial<typeof dateInputMessages>;
};

/**
 * Segmented accessible date input built on `@ui-sdk/react/date-input`.
 * Orders month, day, and year spinbuttons by locale with keyboard stepping and validation styling.
 */
export function DateInput({
  size = "md",
  value: controlledValue,
  defaultValue,
  locale,
  labels,
  className,
  children,
  ...props
}: DateInputProps) {
  const { locale: providerLocale } = useLocale();

  return (
    <DateInputLabelsContext.Provider value={labels}>
      <UiDateInput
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
              <DateInputSegment key={segment.key} segment={segment} />
            )))}
      </UiDateInput>
    </DateInputLabelsContext.Provider>
  );
}

export type DateInputSegmentProps = ComponentProps<typeof UiDateInputSegment> & {
  /** Localized accessible label overrides for this segment. */
  labels?: Partial<typeof dateInputMessages>;
};

/** Individual editable spinbutton or literal separator rendered inside `DateInput`. */
export function DateInputSegment({
  segment,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: DateInputSegmentProps) {
  const inheritedLabels = useContext(DateInputLabelsContext);
  const t = useMessages("date-input", UNSET_MESSAGES, labels ?? inheritedLabels);

  let resolvedAriaLabel = ariaLabel;
  if (resolvedAriaLabel === undefined && segment.editable && isSegmentMessageKey(segment.type)) {
    resolvedAriaLabel = t(segment.type) || undefined;
  }

  return (
    <UiDateInputSegment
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
              segment.type === "year"
                ? "w-[4.4ch]"
                : segment.type === "dayPeriod"
                  ? "w-[3.4ch] font-sans font-medium"
                  : "w-[2.4ch]",
            )
          : "select-none px-0.5 text-muted-foreground/75",
      )}
    />
  );
}
