"use client";

import {
  createRadioGroupController,
  Radio as UiRadio,
  RadioGroup as UiRadioGroup,
  RadioIndicator as UiRadioIndicator,
} from "@ui-sdk/react/radio";
import type { ComponentProps } from "react";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createRadioGroupController };

export type RadioSize = "sm" | "md";
export type RadioGroupOrientation = "vertical" | "horizontal";

export type RadioGroupProps<T extends string = string> = ComponentProps<
  typeof UiRadioGroup<T>
> & {
  /** Layout direction for grouped radio options. Default: "vertical" */
  orientation?: RadioGroupOrientation;
  /** Play the mechanical tick sound when selection changes. Default: false */
  sound?: boolean;
};

/**
 * Single-choice radio group built on `@ui-sdk/react/radio`.
 * Provides roving arrow-key navigation, form submission, and optional tactile tick audio.
 */
export function RadioGroup<T extends string = string>({
  orientation = "vertical",
  sound = false,
  className,
  onValueChange,
  ...props
}: RadioGroupProps<T>) {
  const playTick = useSound(tickSound, { enabled: sound });

  return (
    <UiRadioGroup<T>
      {...(props as ComponentProps<typeof UiRadioGroup<T>>)}
      onValueChange={(value, details) => {
        (onValueChange as ((v: T | null, d: typeof details) => void) | undefined)?.(value, details);
        if (details.canceled) return;
        if (sound) playTick();
      }}
      className={withClasses(
        className,
        "flex",
        orientation === "horizontal" ? "flex-row flex-wrap items-center gap-4" : "flex-col gap-2.5",
        "data-[disabled]:opacity-60",
      )}
    />
  );
}

export type RadioProps = ComponentProps<typeof UiRadio> & {
  /** Outer ring diameter. Default: "md" */
  size?: RadioSize;
};

/** Individual radio button inside a `RadioGroup`. */
export function Radio({ size = "md", className, children, ...props }: RadioProps) {
  return (
    <UiRadio
      {...props}
      className={withClasses(
        className,
        "group/radio relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-card shadow-xs",
        "transition-[background-color,border-color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-foreground/40 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "data-[checked]:border-fader-accent data-[checked]:bg-fader-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
        "data-[readonly]:cursor-default",
        size === "sm" ? "size-4" : "size-5",
      )}
    >
      {children ?? <RadioIndicator size={size} />}
    </UiRadio>
  );
}

export type RadioIndicatorProps = ComponentProps<typeof UiRadioIndicator> & {
  /** Inner dot diameter. The dot `Radio` draws itself follows its `size`; one you place by hand does not, so give it the same `size`. Default: "md" */
  size?: RadioSize;
};

/** Animated selection dot rendered inside `Radio`. */
export function RadioIndicator({ size = "md", className, ...props }: RadioIndicatorProps) {
  return (
    <UiRadioIndicator
      {...props}
      className={withClasses(
        className,
        "pointer-events-none block rounded-full bg-fader-accent-foreground",
        "[scale:1] opacity-100 transition-[opacity,scale] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)]",
        "data-starting-style:opacity-0 data-starting-style:[scale:0.35]",
        "data-ending-style:opacity-0 data-ending-style:[scale:0.35] data-ending-style:duration-100",
        "motion-reduce:transition-none motion-reduce:[scale:1]!",
        size === "sm" ? "size-1.5" : "size-2",
      )}
    />
  );
}
