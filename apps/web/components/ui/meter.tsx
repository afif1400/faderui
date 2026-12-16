"use client";

import {
  Meter as UiMeter,
  MeterIndicator as UiMeterIndicator,
  MeterLabel as UiMeterLabel,
  MeterTrack as UiMeterTrack,
  MeterValue as UiMeterValue,
  type NumberFormat,
} from "@ui-sdk/react/meter";
import { type ComponentProps, createContext, useContext } from "react";
import { withClasses } from "@/lib/with-classes";

export type { NumberFormat };

export type MeterTone = "auto" | "accent" | "success" | "warning" | "destructive";
export type ResolvedMeterTone = Exclude<MeterTone, "auto">;
export type MeterSize = "sm" | "md" | "lg";

type MeterStyleContextValue = {
  tone: ResolvedMeterTone;
  size: MeterSize;
};

const MeterStyleContext = createContext<MeterStyleContextValue>({
  tone: "accent",
  size: "md",
});

const TRACK_SIZE_CLASSES: Record<MeterSize, string> = {
  sm: "h-1.5",
  md: "h-2",
  lg: "h-3",
};

const INDICATOR_TONE_CLASSES: Record<ResolvedMeterTone, string> = {
  accent: "bg-fader-accent",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
};

const VALUE_TONE_CLASSES: Record<ResolvedMeterTone, string> = {
  accent: "text-muted-foreground",
  success: "text-success",
  warning: "text-foreground",
  destructive: "text-destructive",
};

function resolveMeterTone({
  value,
  min,
  max,
  low,
  high,
  optimum,
  tone,
}: {
  value: number;
  min: number;
  max: number;
  low?: number;
  high?: number;
  optimum?: number;
  tone: MeterTone;
}): ResolvedMeterTone {
  if (tone !== "auto") return tone;
  if (low === undefined && high === undefined && optimum === undefined) return "accent";

  const clamped = Math.min(max, Math.max(min, value));
  const resolvedOptimum = optimum ?? (min + max) / 2;
  const regionOf = (n: number) => {
    if (low !== undefined && n < low) return 0;
    if (high !== undefined && n > high) return 2;
    return 1;
  };

  const distance = Math.abs(regionOf(clamped) - regionOf(resolvedOptimum));
  if (distance === 0) return "success";
  if (distance === 1) return "warning";
  return "destructive";
}

export type MeterProps = ComponentProps<typeof UiMeter> & {
  /** Lower threshold below which readings fall into the low region. */
  low?: number;
  /** Upper threshold above which readings fall into the high region. */
  high?: number;
  /** Target value marking the optimal region (`success`), with adjacent (`warning`) and opposite (`destructive`) regions. */
  optimum?: number;
  /** Indicator color override; `"auto"` derives `success`, `warning`, or `destructive` from `low`/`high`/`optimum`, and is `accent` when none of the three is set. Default: "auto" */
  tone?: MeterTone;
  /** Track height preset. Default: "md" */
  size?: MeterSize;
};

/**
 * Semantic gauge meter built on `@ui-sdk/react/meter`.
 * Evaluates HTML `<meter>` `low`/`high`/`optimum` thresholds to shift tone cleanly across
 * `success`, `warning`, and `destructive` tokens while formatting values for screen readers.
 */
export function Meter({
  value,
  min = 0,
  max = 100,
  low,
  high,
  optimum,
  tone = "auto",
  size = "md",
  className,
  children,
  ...props
}: MeterProps) {
  const resolvedTone = resolveMeterTone({ value, min, max, low, high, optimum, tone });

  return (
    <MeterStyleContext.Provider value={{ tone: resolvedTone, size }}>
      <UiMeter
        {...props}
        value={value}
        min={min}
        max={max}
        data-tone={resolvedTone}
        className={withClasses(className, "flex w-full flex-col gap-2")}
      >
        {children ?? (
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        )}
      </UiMeter>
    </MeterStyleContext.Provider>
  );
}

export type MeterLabelProps = ComponentProps<typeof UiMeterLabel>;

/** Accessible visible label naming the `Meter`. */
export function MeterLabel({ className, ...props }: MeterLabelProps) {
  return (
    <UiMeterLabel
      {...props}
      className={withClasses(className, "text-sm font-medium text-foreground")}
    />
  );
}

export type MeterValueProps = ComponentProps<typeof UiMeterValue>;

/** Formatted numeric readout for the current `Meter` measurement. */
export function MeterValue({ className, ...props }: MeterValueProps) {
  const { tone } = useContext(MeterStyleContext);

  return (
    <UiMeterValue
      {...props}
      className={withClasses(className, "text-xs font-medium tabular-nums", VALUE_TONE_CLASSES[tone])}
    />
  );
}

export type MeterTrackProps = ComponentProps<typeof UiMeterTrack>;

/** Background rail containing `MeterIndicator`. */
export function MeterTrack({ className, ...props }: MeterTrackProps) {
  const { size } = useContext(MeterStyleContext);

  return (
    <UiMeterTrack
      {...props}
      className={withClasses(
        className,
        "relative w-full overflow-hidden rounded-full bg-surface-3 shadow-inner",
        TRACK_SIZE_CLASSES[size],
      )}
    />
  );
}

export type MeterIndicatorProps = ComponentProps<typeof UiMeterIndicator>;

/** Filled bar styled with the resolved threshold tone inside `MeterTrack`. */
export function MeterIndicator({ className, ...props }: MeterIndicatorProps) {
  const { tone } = useContext(MeterStyleContext);

  return (
    <UiMeterIndicator
      {...props}
      data-tone={tone}
      className={withClasses(
        className,
        "h-full rounded-full",
        "transition-[width,background-color] duration-[var(--spring-glide-duration)] ease-[var(--spring-glide)]",
        "motion-reduce:transition-none",
        INDICATOR_TONE_CLASSES[tone],
      )}
    />
  );
}
