"use client";

import {
  type CalendarAnchorChangeReason,
  type CalendarChangeOptions,
  type CalendarController,
  type CalendarDayState,
  type CalendarFocusedChangeReason,
  type CalendarGridCell,
  type CalendarGridState,
  type CalendarHeadingState,
  type CalendarMode,
  type CalendarMonthChangeReason,
  type CalendarSelectOption,
  type CalendarSelectState,
  type CalendarState,
  type CalendarStepState,
  type CalendarValue,
  type CalendarValueChangeReason,
  type CalendarWeekdayState,
  createCalendarController,
  type DateMatcher,
  type DateMatchers,
  type ISOMonth,
  Calendar as UiCalendar,
  CalendarDay as UiCalendarDay,
  CalendarGrid as UiCalendarGrid,
  CalendarHeading as UiCalendarHeading,
  CalendarMonthSelect as UiCalendarMonthSelect,
  CalendarNext as UiCalendarNext,
  CalendarPrevious as UiCalendarPrevious,
  CalendarWeekday as UiCalendarWeekday,
  CalendarWeekdays as UiCalendarWeekdays,
  CalendarWeeks as UiCalendarWeeks,
  CalendarYearSelect as UiCalendarYearSelect,
} from "@ui-sdk/react/calendar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ComponentProps, createContext, useCallback, useContext, useMemo } from "react";
import { useLocale, useMessages } from "@/lib/i18n";
import { CHIP, LIT_SHADOW } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createCalendarController };
export type {
  CalendarAnchorChangeReason,
  CalendarChangeOptions,
  CalendarController,
  CalendarDayState,
  CalendarFocusedChangeReason,
  CalendarGridCell,
  CalendarGridState,
  CalendarHeadingState,
  CalendarMode,
  CalendarMonthChangeReason,
  CalendarSelectOption,
  CalendarSelectState,
  CalendarState,
  CalendarStepState,
  CalendarValue,
  CalendarValueChangeReason,
  CalendarWeekdayState,
  DateMatcher,
  DateMatchers,
  ISOMonth,
};

/** Default English accessible labels for `Calendar` navigation and select controls. */
export const calendarMessages = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  monthSelect: "Month",
  yearSelect: "Year",
};

type CalendarLabelsContextValue = Partial<typeof calendarMessages> | undefined;

const CalendarLabelsContext = createContext<CalendarLabelsContextValue>(undefined);

export type CalendarProps = ComponentProps<typeof UiCalendar> & {
  /** Play the mechanical tick sound when selecting dates or stepping months. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for navigation buttons and month/year selects. */
  labels?: Partial<typeof calendarMessages>;
};

/**
 * Accessible month grid supporting single, range, and multi-date selection on `@ui-sdk/react/calendar`.
 * Renders a complete styled calendar when no children are passed, or composes individual parts.
 */
export function Calendar({
  value: controlledValue,
  defaultValue,
  month: controlledMonth,
  defaultMonth,
  months = 1,
  locale,
  sound = false,
  labels,
  onValueChange,
  onMonthChange,
  className,
  children,
  ...props
}: CalendarProps) {
  const { locale: providerLocale } = useLocale();
  const playTick = useSound(tickSound, { enabled: sound });

  const handleValueChange = useCallback<NonNullable<CalendarProps["onValueChange"]>>(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (sound) playTick();
    },
    [onValueChange, playTick, sound],
  );

  const handleMonthChange = useCallback<NonNullable<CalendarProps["onMonthChange"]>>(
    (next, details) => {
      onMonthChange?.(next, details);
      if (details.canceled) return;
      if (sound && (details.reason === "previous-press" || details.reason === "next-press")) {
        playTick({ pitch: 1.08 });
      }
    },
    [onMonthChange, playTick, sound],
  );

  const gridOffsets = useMemo(
    () => Array.from({ length: Math.max(1, months) }, (_, index) => index),
    [months],
  );

  return (
    <CalendarLabelsContext.Provider value={labels}>
      <UiCalendar
        {...props}
        months={months}
        locale={locale ?? providerLocale}
        value={controlledValue}
        defaultValue={controlledValue === undefined ? defaultValue : undefined}
        month={controlledMonth}
        defaultMonth={controlledMonth === undefined ? defaultMonth : undefined}
        onValueChange={handleValueChange}
        onMonthChange={handleMonthChange}
        className={withClasses(
          className,
          "inline-flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 text-card-foreground shadow-xs",
          "data-[disabled]:opacity-55",
        )}
      >
        {children ?? (
          <>
            <CalendarHeader>
              <CalendarPrevious />
              <CalendarHeading />
              <CalendarNext />
            </CalendarHeader>
            <div className="flex flex-wrap items-start gap-4">
              {gridOffsets.map((offset) => (
                <CalendarGrid key={offset} offset={offset} />
              ))}
            </div>
          </>
        )}
      </UiCalendar>
    </CalendarLabelsContext.Provider>
  );
}

export type CalendarHeaderProps = ComponentProps<"div">;

/** Header row aligning month navigation controls and the active `CalendarHeading`. */
export function CalendarHeader({ className, ...props }: CalendarHeaderProps) {
  return (
    <div
      {...props}
      className={cn("flex items-center justify-between gap-2 px-0.5", className)}
    />
  );
}

export type CalendarHeadingProps = ComponentProps<typeof UiCalendarHeading>;

/** Live month-and-year heading naming the displayed `CalendarGrid`. */
export function CalendarHeading({ className, ...props }: CalendarHeadingProps) {
  return (
    <UiCalendarHeading
      {...props}
      className={withClasses(
        className,
        "text-sm font-semibold tracking-tight text-foreground select-none",
      )}
    />
  );
}

export type CalendarPreviousProps = ComponentProps<typeof UiCalendarPrevious> & {
  /** Localized accessible label overrides for the previous-month button. */
  labels?: Partial<typeof calendarMessages>;
};

/** Button that navigates to the previous month or page. */
export function CalendarPrevious({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: CalendarPreviousProps) {
  const inheritedLabels = useContext(CalendarLabelsContext);
  const t = useMessages("calendar", calendarMessages, labels ?? inheritedLabels);

  return (
    <UiCalendarPrevious
      {...props}
      aria-label={ariaLabel ?? t("previousMonth")}
      className={withClasses(
        className,
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        CHIP,
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-35",
      )}
    >
      {children ?? <ChevronLeft className="size-4" aria-hidden="true" />}
    </UiCalendarPrevious>
  );
}

export type CalendarNextProps = ComponentProps<typeof UiCalendarNext> & {
  /** Localized accessible label overrides for the next-month button. */
  labels?: Partial<typeof calendarMessages>;
};

/** Button that navigates to the next month or page. */
export function CalendarNext({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: CalendarNextProps) {
  const inheritedLabels = useContext(CalendarLabelsContext);
  const t = useMessages("calendar", calendarMessages, labels ?? inheritedLabels);

  return (
    <UiCalendarNext
      {...props}
      aria-label={ariaLabel ?? t("nextMonth")}
      className={withClasses(
        className,
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        CHIP,
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-35",
      )}
    >
      {children ?? <ChevronRight className="size-4" aria-hidden="true" />}
    </UiCalendarNext>
  );
}

/**
 * The month and year selects, drawn as pills like the other controls. Safari gives a native select
 * its own shape and arrow, so both come from here; the arrow's grey reads on light and dark.
 */
const SELECT_CLASS = cn(
  // The arrow is the background image, so the light here is a colour and a shadow, not a gradient.
  "[--mat-face:var(--background)] dark:[--mat-face:color-mix(in_oklab,var(--card),white_5%)] bg-[color:var(--mat-face)]",
  LIT_SHADOW,
  "h-8 cursor-pointer appearance-none rounded-full border border-border ps-3.5 pe-7 text-xs pointer-coarse:text-base font-medium text-foreground outline-none",
  "bg-[image:url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%23858585%27%20stroke-width=%272.5%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27m6%209%206%206%206-6%27/%3E%3C/svg%3E)] bg-[size:0.75rem] bg-[position:right_0.75rem_center] bg-no-repeat rtl:bg-[position:left_0.75rem_center]",
);

export type CalendarMonthSelectProps = ComponentProps<typeof UiCalendarMonthSelect> & {
  /** Localized accessible label overrides for the month select element. */
  labels?: Partial<typeof calendarMessages>;
};

/** Native month selector for jumping directly to any month in the visible year. */
export function CalendarMonthSelect({
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: CalendarMonthSelectProps) {
  const inheritedLabels = useContext(CalendarLabelsContext);
  const t = useMessages("calendar", calendarMessages, labels ?? inheritedLabels);

  return (
    <UiCalendarMonthSelect
      {...props}
      aria-label={ariaLabel ?? t("monthSelect")}
      className={withClasses(
        className,
        SELECT_CLASS,
        "transition-[border-color,box-shadow] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    />
  );
}

export type CalendarYearSelectProps = ComponentProps<typeof UiCalendarYearSelect> & {
  /** Localized accessible label overrides for the year select element. */
  labels?: Partial<typeof calendarMessages>;
};

/** Native year selector for jumping directly across years within `min` and `max`. */
export function CalendarYearSelect({
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: CalendarYearSelectProps) {
  const inheritedLabels = useContext(CalendarLabelsContext);
  const t = useMessages("calendar", calendarMessages, labels ?? inheritedLabels);

  return (
    <UiCalendarYearSelect
      {...props}
      aria-label={ariaLabel ?? t("yearSelect")}
      className={withClasses(
        className,
        SELECT_CLASS,
        "tabular-nums",
        "transition-[border-color,box-shadow] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    />
  );
}

export type CalendarGridProps = ComponentProps<typeof UiCalendarGrid>;

/** Single-month ARIA grid table. Renders styled weekday headers and weeks automatically when empty. */
export function CalendarGrid({ className, children, ...props }: CalendarGridProps) {
  return (
    <UiCalendarGrid
      {...props}
      className={withClasses(className, "w-fit border-collapse select-none")}
    >
      {children ?? (
        <>
          <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
          <CalendarWeeks>{(cell) => <CalendarDay value={cell.date} />}</CalendarWeeks>
        </>
      )}
    </UiCalendarGrid>
  );
}

export type CalendarWeekdaysProps = ComponentProps<typeof UiCalendarWeekdays>;

/** Table header row holding `CalendarWeekday` column headers. */
export function CalendarWeekdays({ className, ...props }: CalendarWeekdaysProps) {
  return <UiCalendarWeekdays {...props} className={cn(className)} />;
}

export type CalendarWeekdayProps = ComponentProps<typeof UiCalendarWeekday>;

/** Individual weekday column header cell inside `CalendarWeekdays`. */
export function CalendarWeekday({ className, ...props }: CalendarWeekdayProps) {
  return (
    <UiCalendarWeekday
      {...props}
      className={withClasses(
        className,
        "size-9 pb-1 text-center text-[11px] font-medium tracking-wide text-muted-foreground",
      )}
    />
  );
}

export type CalendarWeeksProps = ComponentProps<typeof UiCalendarWeeks>;

/** Table body rendering week rows of `CalendarDay` gridcells. */
export function CalendarWeeks({ className, ...props }: CalendarWeeksProps) {
  return <UiCalendarWeeks {...props} className={cn(className)} />;
}

export type CalendarDayProps = ComponentProps<typeof UiCalendarDay>;

/** Focusable calendar day cell supporting single, range, multi-date, today, and unavailable states. */
export function CalendarDay({ className, ...props }: CalendarDayProps) {
  return (
    <UiCalendarDay
      {...props}
      className={withClasses(
        className,
        "relative size-9 cursor-pointer rounded-lg p-0 text-center text-sm font-normal text-foreground tabular-nums outline-none",
        "transition-[background-color,color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
        "data-[today]:font-semibold data-[today]:underline data-[today]:underline-offset-2 data-[today]:not-data-[selected]:not-data-[range-start]:not-data-[range-end]:text-fader-accent",
        "data-[outside]:text-muted-foreground/45",
        "data-[selected]:not-data-[range-middle]:bg-primary data-[selected]:not-data-[range-middle]:font-medium data-[selected]:not-data-[range-middle]:text-primary-foreground data-[selected]:not-data-[range-middle]:hover:bg-primary/90",
        "data-[range-middle]:rounded-none data-[range-middle]:bg-fader-accent/15 data-[range-middle]:text-foreground data-[range-middle]:hover:bg-fader-accent/25",
        "data-[range-start]:rounded-l-lg data-[range-start]:rounded-r-none data-[range-start]:bg-primary data-[range-start]:text-primary-foreground",
        "data-[range-end]:rounded-r-lg data-[range-end]:rounded-l-none data-[range-end]:bg-primary data-[range-end]:text-primary-foreground",
        "data-[range-start]:data-[range-end]:rounded-lg",
        "data-[preview]:bg-fader-accent/12 data-[preview]:text-foreground",
        "data-[unavailable]:cursor-not-allowed data-[unavailable]:text-muted-foreground/40 data-[unavailable]:line-through data-[unavailable]:hover:bg-transparent",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-35",
      )}
    />
  );
}
