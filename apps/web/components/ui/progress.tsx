"use client";

import {
  type NumberFormat,
  Progress as UiProgress,
  ProgressIndicator as UiProgressIndicator,
  ProgressLabel as UiProgressLabel,
  ProgressTrack as UiProgressTrack,
  ProgressValue as UiProgressValue,
} from "@ui-sdk/react/progress";
import { type ComponentProps, createContext, useContext } from "react";
import { withClasses } from "@/lib/with-classes";

export type { NumberFormat };

export type ProgressVariant = "accent" | "primary" | "success";
export type ProgressSize = "sm" | "md" | "lg";

type ProgressStyleContextValue = {
  variant: ProgressVariant;
  size: ProgressSize;
};

const ProgressStyleContext = createContext<ProgressStyleContextValue>({
  variant: "accent",
  size: "md",
});

const TRACK_SIZE_CLASSES: Record<ProgressSize, string> = {
  sm: "h-1.5",
  md: "h-2",
  lg: "h-3",
};

const INDICATOR_VARIANT_CLASSES: Record<ProgressVariant, string> = {
  accent:
    "bg-fader-accent data-[indeterminate]:bg-linear-to-r data-[indeterminate]:from-transparent data-[indeterminate]:via-fader-accent data-[indeterminate]:to-transparent",
  primary:
    "bg-primary data-[indeterminate]:bg-linear-to-r data-[indeterminate]:from-transparent data-[indeterminate]:via-primary data-[indeterminate]:to-transparent",
  success:
    "bg-success data-[indeterminate]:bg-linear-to-r data-[indeterminate]:from-transparent data-[indeterminate]:via-success data-[indeterminate]:to-transparent",
};

export type ProgressProps = ComponentProps<typeof UiProgress> & {
  /** Fill color token applied to the progress indicator. Default: "accent" */
  variant?: ProgressVariant;
  /** Track height preset. Default: "md" */
  size?: ProgressSize;
};

/**
 * Determinate or indeterminate progress bar built on `@ui-sdk/react/progress`.
 * Glides smoothly on Fader UI's glide spring when determinate, sweeps when indeterminate,
 * and falls back cleanly under reduced motion.
 */
export function Progress({
  variant = "accent",
  size = "md",
  className,
  children,
  ...props
}: ProgressProps) {
  return (
    <ProgressStyleContext.Provider value={{ variant, size }}>
      <UiProgress
        {...props}
        className={withClasses(className, "flex w-full flex-col gap-2")}
      >
        {children ?? (
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        )}
      </UiProgress>
    </ProgressStyleContext.Provider>
  );
}

export type ProgressLabelProps = ComponentProps<typeof UiProgressLabel>;

/** Accessible visible label naming the `Progress` bar. */
export function ProgressLabel({ className, ...props }: ProgressLabelProps) {
  return (
    <UiProgressLabel
      {...props}
      className={withClasses(className, "text-sm font-medium text-foreground")}
    />
  );
}

export type ProgressValueProps = ComponentProps<typeof UiProgressValue>;

/** Formatted numeric readout for the current `Progress` value. */
export function ProgressValue({ className, ...props }: ProgressValueProps) {
  return (
    <UiProgressValue
      {...props}
      className={withClasses(className, "text-xs font-medium tabular-nums text-muted-foreground")}
    />
  );
}

export type ProgressTrackProps = ComponentProps<typeof UiProgressTrack>;

/** Background rail containing `ProgressIndicator`. */
export function ProgressTrack({ className, ...props }: ProgressTrackProps) {
  const { size } = useContext(ProgressStyleContext);

  return (
    <UiProgressTrack
      {...props}
      className={withClasses(
        className,
        "relative w-full overflow-hidden rounded-full bg-surface-3 shadow-inner",
        TRACK_SIZE_CLASSES[size],
      )}
    />
  );
}

export type ProgressIndicatorProps = ComponentProps<typeof UiProgressIndicator>;

/** Animated fill bar sized from `Progress` value or sweeping while indeterminate. */
export function ProgressIndicator({ className, ...props }: ProgressIndicatorProps) {
  const { variant } = useContext(ProgressStyleContext);

  return (
    <UiProgressIndicator
      {...props}
      className={withClasses(
        className,
        "h-full rounded-full",
        "transition-[width,background-color] duration-[var(--spring-glide-duration)] ease-[var(--spring-glide)]",
        "data-[indeterminate]:w-full data-[indeterminate]:bg-[length:200%_100%] data-[indeterminate]:animate-shimmer",
        "motion-reduce:transition-none motion-reduce:data-[indeterminate]:animate-none motion-reduce:data-[indeterminate]:bg-none motion-reduce:data-[indeterminate]:opacity-65",
        INDICATOR_VARIANT_CLASSES[variant],
      )}
    />
  );
}
