"use client";

import {
  createDatePickerController,
  type DateMatcher,
  type DateMatchers,
  type DatePickerChangeOptions,
  type DatePickerClearState,
  type DatePickerContentState,
  type DatePickerController,
  type DatePickerDismissReason,
  type DatePickerHintState,
  type DatePickerInputState,
  type DatePickerMode,
  type DatePickerMonthChangeReason,
  type DatePickerOpenChangeReason,
  type DatePickerPresetState,
  type DatePickerState,
  type DatePickerTriggerState,
  type DatePickerValue,
  type DatePickerValueChangeReason,
  type ISOMonth,
  DatePicker as UiDatePicker,
  DatePickerClear as UiDatePickerClear,
  DatePickerContent as UiDatePickerContent,
  DatePickerHint as UiDatePickerHint,
  DatePickerInput as UiDatePickerInput,
  DatePickerPreset as UiDatePickerPreset,
  DatePickerTrigger as UiDatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import { useFieldControl } from "@ui-sdk/react/field";
import { Calendar as CalendarIcon, X } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
} from "@/components/ui/calendar";
import { useLocale, useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import {
  type OpenChange,
  POPUP_MOTION_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { withClasses } from "@/lib/with-classes";

export {
  CalendarDay,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
  createDatePickerController,
};
export type {
  DateMatcher,
  DateMatchers,
  DatePickerChangeOptions,
  DatePickerClearState,
  DatePickerContentState,
  DatePickerController,
  DatePickerDismissReason,
  DatePickerHintState,
  DatePickerInputState,
  DatePickerMode,
  DatePickerMonthChangeReason,
  DatePickerOpenChangeReason,
  DatePickerPresetState,
  DatePickerState,
  DatePickerTriggerState,
  DatePickerValue,
  DatePickerValueChangeReason,
  ISOMonth,
};

const DATE_PICKER_PANEL = '[data-slot="date-picker-content"]';

/** Default English accessible labels for `DatePicker` controls. */
export const datePickerMessages = {
  trigger: "Choose date",
  clear: "Clear date",
  startDate: "Start date",
  endDate: "End date",
  rangeSeparator: "to",
};

// Reads as an empty string while unset, so a label equal to the English default still counts as
// set. An unset trigger keeps the name UI SDK builds, which also says the chosen date.
const UNSET_TRIGGER = { trigger: "" };

export type DatePickerSize = "sm" | "md" | "lg";

const INPUT_SIZE_CLASSES: Record<DatePickerSize, string> = {
  sm: "h-8 px-3.5 text-xs rounded-full",
  md: "h-9 px-4 text-sm rounded-full",
  lg: "h-11 px-5 text-sm rounded-full",
};

type DatePickerContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  months: number;
  range: boolean;
  inField: boolean;
  labels?: Partial<typeof datePickerMessages>;
};

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

export type DatePickerProps = ComponentProps<typeof UiDatePicker> & {
  /** Play the mechanical tick sound when a date, range, or preset is chosen. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for trigger, clear, and range controls. */
  labels?: Partial<typeof datePickerMessages>;
};

/**
 * Date picker combining text input, trigger, and popup calendar built on `@ui-sdk/react/date-picker`.
 * Supports single and range modes, presets, popup spring motion, layer coordination, and opt-in sound.
 */
export function DatePicker({
  open: controlledOpen,
  defaultOpen,
  value: controlledValue,
  defaultValue,
  month: controlledMonth,
  defaultMonth,
  months = 1,
  locale,
  sound = false,
  labels,
  onOpenChange,
  onValueChange,
  className,
  children,
  ...props
}: DatePickerProps) {
  const { locale: providerLocale } = useLocale();
  const t = useMessages("date-picker", datePickerMessages, labels);
  const inField = useFieldControl() !== null;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const playTick = useSound(tickSound, { enabled: sound });

  const panel = usePanelMotion(resolvedOpen, { panel: DATE_PICKER_PANEL });
  const refuseClose = useLayerBridge(resolvedOpen, DATE_PICKER_PANEL);

  const handleOpenChange = useCallback<NonNullable<DatePickerProps["onOpenChange"]>>(
    (next, details) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  const handleValueChange = useCallback<NonNullable<DatePickerProps["onValueChange"]>>(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (
        sound &&
        (details.reason === "item-press" ||
          details.reason === "preset-press" ||
          details.reason === "clear-press")
      ) {
        playTick();
      }
    },
    [onValueChange, playTick, sound],
  );

  const contextValue = useMemo<DatePickerContextValue>(
    () => ({
      contentRef: panel.ref,
      months: Math.max(1, months),
      range: props.mode === "range",
      inField,
      labels,
    }),
    [panel.ref, months, props.mode, inField, labels],
  );

  return (
    <DatePickerContext.Provider value={contextValue}>
      <UiDatePicker
        {...props}
        months={months}
        locale={locale ?? providerLocale}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        value={controlledValue}
        defaultValue={controlledValue === undefined ? defaultValue : undefined}
        month={controlledMonth}
        defaultMonth={controlledMonth === undefined ? defaultMonth : undefined}
        onOpenChange={handleOpenChange}
        onValueChange={handleValueChange}
        className={withClasses(className, "flex flex-col gap-1.5")}
      >
        {children ??
          ((state) => (
            <>
              <div className="flex items-center gap-1.5">
                <DatePickerInput aria-label={state.mode === "range" ? t("startDate") : undefined} />
                {state.mode === "range" ? (
                  <>
                    <span className="text-xs text-muted-foreground select-none" aria-hidden="true">
                      {t("rangeSeparator")}
                    </span>
                    <DatePickerInput end aria-label={t("endDate")} />
                  </>
                ) : null}
                <DatePickerTrigger />
              </div>
              <DatePickerContent />
            </>
          ))}
      </UiDatePicker>
    </DatePickerContext.Provider>
  );
}

export type DatePickerInputProps = Omit<ComponentProps<typeof UiDatePickerInput>, "size"> & {
  /** Control height and text density. Default: "md" */
  size?: DatePickerSize;
};

/** Text field parsing locale-formatted dates on Enter or blur; pass `end` for a range's end date. */
export function DatePickerInput({
  size = "md",
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: DatePickerInputProps) {
  const ctx = useContext(DatePickerContext);
  const t = useMessages("date-picker", datePickerMessages, ctx?.labels);
  // A field's label names the start, so only your own `startDate` text replaces it there.
  const startLabel = ctx?.range
    ? (ctx.labels?.startDate ?? (ctx.inField ? undefined : t("startDate")))
    : undefined;
  const resolvedAriaLabel =
    ariaLabel ?? (ariaLabelledBy ? undefined : props.end ? t("endDate") : startLabel);

  return (
    <UiDatePickerInput
      {...props}
      aria-label={resolvedAriaLabel}
      aria-labelledby={ariaLabelledBy}
      className={withClasses(
        className,
        "w-full min-w-0 border border-border bg-card font-mono pointer-coarse:text-base text-foreground tabular-nums shadow-xs outline-none",
        "placeholder:font-sans placeholder:text-muted-foreground/75",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[invalid]:border-destructive data-[invalid]:focus-visible:ring-destructive/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "read-only:bg-surface-2/60",
        INPUT_SIZE_CLASSES[size],
      )}
    />
  );
}

export type DatePickerTriggerProps = ComponentProps<typeof UiDatePickerTrigger> & {
  /** Localized accessible label overrides for the calendar toggle button. Without `trigger`, its name is in English and also says the chosen date. */
  labels?: Partial<typeof datePickerMessages>;
};

/** Button that opens and closes the `DatePickerContent` calendar popup. */
export function DatePickerTrigger({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: DatePickerTriggerProps) {
  const ctx = useContext(DatePickerContext);
  const ownLabels: Partial<typeof UNSET_TRIGGER> | undefined = labels ?? ctx?.labels;
  const t = useMessages("date-picker", UNSET_TRIGGER, ownLabels);
  const resolvedAriaLabel = ariaLabel ?? (t("trigger") || undefined);

  return (
    <UiDatePickerTrigger
      {...props}
      aria-label={resolvedAriaLabel}
      className={withClasses(
        className,
        "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs outline-none",
        "transition-[border-color,background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[open]:border-border-strong data-[open]:bg-surface-2 data-[open]:text-foreground",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    >
      {children ?? <CalendarIcon className="size-4" aria-hidden="true" />}
    </UiDatePickerTrigger>
  );
}

export type DatePickerClearProps = ComponentProps<typeof UiDatePickerClear> & {
  /** Localized accessible label overrides for the clear button. */
  labels?: Partial<typeof datePickerMessages>;
};

/** Button that clears the selected date or range and returns focus to the input. */
export function DatePickerClear({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: DatePickerClearProps) {
  const ctx = useContext(DatePickerContext);
  const t = useMessages("date-picker", datePickerMessages, labels ?? ctx?.labels);

  return (
    <UiDatePickerClear
      {...props}
      aria-label={ariaLabel ?? t("clear")}
      className={withClasses(
        className,
        "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        "transition-[color,background-color,scale,opacity] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "data-[empty]:hidden data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    >
      {children ?? <X className="size-3.5" aria-hidden="true" />}
    </UiDatePickerClear>
  );
}

export type DatePickerHintProps = ComponentProps<typeof UiDatePickerHint>;

/** Helper caption describing the expected date format for `DatePickerInput`. */
export function DatePickerHint({ className, ...props }: DatePickerHintProps) {
  return (
    <UiDatePickerHint
      {...props}
      className={withClasses(className, "text-xs text-muted-foreground")}
    />
  );
}

export type DatePickerContentProps = Omit<ComponentProps<typeof UiDatePickerContent>, "sideOffset"> & {
  /**
   * Gap between the input and the popup, in pixels.
   * @defaultValue 8
   */
  sideOffset?: number;
};

/** Positioned popup panel holding the calendar grid with directional spring arrival and exit. */
export function DatePickerContent({
  sideOffset = 8,
  className,
  ref,
  children,
  ...props
}: DatePickerContentProps) {
  const ctx = useContext(DatePickerContext);
  const monthCount = ctx?.months ?? 1;
  const gridOffsets = useMemo(
    () => Array.from({ length: monthCount }, (_, index) => index),
    [monthCount],
  );

  return (
    <UiDatePickerContent
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, ctx?.contentRef)}
      className={withClasses(
        className,
        POPUP_MOTION_CLASS,
        "z-50 flex w-fit max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-2xl border border-border bg-popover p-3.5 text-popover-foreground shadow-[0_16px_40px_-14px_rgb(0_0_0/0.24)] outline-none",
        "data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-lg data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:border-b-0",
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
    </UiDatePickerContent>
  );
}

export type DatePickerPresetProps = ComponentProps<typeof UiDatePickerPreset>;

/** Shortcut button inside `DatePickerContent` that selects a preset date or range. */
export function DatePickerPreset({ className, ...props }: DatePickerPresetProps) {
  return (
    <UiDatePickerPreset
      {...props}
      className={withClasses(
        className,
        "inline-flex h-8 cursor-pointer select-none items-center justify-center rounded-full border border-border bg-background px-3.5 text-xs font-medium text-foreground outline-none",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[selected]:border-primary data-[selected]:bg-primary data-[selected]:text-primary-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    />
  );
}
