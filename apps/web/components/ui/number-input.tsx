"use client";

import {
  createNumberInputController,
  type NumberInputButtonState,
  type NumberInputController,
  type NumberInputState,
  type NumberInputValueChangeReason,
  NumberInput as UiNumberInput,
  NumberInputControl as UiNumberInputControl,
  NumberInputDecrement as UiNumberInputDecrement,
  NumberInputGroup as UiNumberInputGroup,
  NumberInputIncrement as UiNumberInputIncrement,
  NumberInputScrubArea as UiNumberInputScrubArea,
  NumberInputScrubAreaCursor as UiNumberInputScrubAreaCursor,
} from "@ui-sdk/react/number-input";
import { Minus, MoveHorizontal, Plus } from "lucide-react";
import { type ComponentProps, useCallback } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createNumberInputController };
export type {
  NumberInputButtonState,
  NumberInputController,
  NumberInputState,
  NumberInputValueChangeReason,
};

export type NumberInputSize = "sm" | "md" | "lg";

/** Default English labels for NumberInput step buttons. */
export const numberInputMessages = {
  decrement: "Decrease value",
  increment: "Increase value",
};

const GROUP_SIZE_CLASSES: Record<NumberInputSize, string> = {
  sm: "h-8 rounded-full text-xs",
  md: "h-9 rounded-full text-sm",
  lg: "h-11 rounded-full text-sm",
};

const STEP_REASONS = new Set<NumberInputValueChangeReason>([
  "increment-press",
  "decrement-press",
  "step-key",
  "wheel",
  "scrub",
]);

export type NumberInputProps = ComponentProps<typeof UiNumberInput> & {
  /** Play the mechanical tick sound when stepping or scrubbing the value. Default: false */
  sound?: boolean;
};

/**
 * Locale-aware numeric input built on `@ui-sdk/react/number-input` with
 * hold-to-repeat steppers, pointer scrubbing, and plain numeric form submission.
 */
export function NumberInput({
  sound = false,
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: NumberInputProps) {
  const playTick = useSound(tickSound, { enabled: sound });

  const handleValueChange = useCallback<
    NonNullable<NumberInputProps["onValueChange"]>
  >(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (sound && STEP_REASONS.has(details.reason)) {
        playTick();
      }
    },
    [onValueChange, playTick, sound],
  );

  return (
    <UiNumberInput
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={handleValueChange}
      className={withClasses(className, "flex w-full flex-col gap-1.5")}
    />
  );
}

export type NumberInputGroupProps = ComponentProps<typeof UiNumberInputGroup> & {
  /** Shared height and corner radius for the grouped numeric input. Default: "md" */
  size?: NumberInputSize;
};

/** Framed container holding `NumberInputControl` alongside decrement and increment buttons. */
export function NumberInputGroup({
  size = "md",
  className,
  ...props
}: NumberInputGroupProps) {
  return (
    <UiNumberInputGroup
      {...props}
      className={withClasses(
        className,
        "inline-flex w-full items-center overflow-hidden border border-border bg-card text-foreground shadow-xs",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
        "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:focus-within:ring-destructive/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
        GROUP_SIZE_CLASSES[size],
      )}
    />
  );
}

export type NumberInputControlProps = ComponentProps<
  typeof UiNumberInputControl
>;

/** Text input rendering the formatted number and accepting typed or arrow-key edits. */
export function NumberInputControl({
  className,
  ...props
}: NumberInputControlProps) {
  return (
    <UiNumberInputControl
      {...props}
      className={withClasses(
        className,
        "h-full w-full min-w-0 flex-1 bg-transparent px-2.5 text-center font-medium tabular-nums pointer-coarse:text-base text-foreground outline-none",
        "placeholder:text-muted-foreground/75 disabled:cursor-not-allowed",
      )}
    />
  );
}

// Step buttons are as tall as the field. The outer side of each is a half circle, so its hover
// fill and focus outline follow the pill's rounded end instead of being cut off by it.
const STEP_BUTTON_CLASS = cn(
  "inline-flex aspect-square h-full shrink-0 cursor-pointer select-none items-center justify-center text-muted-foreground",
  "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
  "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
  "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
  "disabled:pointer-events-none disabled:opacity-35 data-[disabled]:pointer-events-none data-[disabled]:opacity-35",
);

export type NumberInputDecrementProps = ComponentProps<
  typeof UiNumberInputDecrement
> & {
  /** Localized accessible label overrides for the decrement button. */
  labels?: Partial<typeof numberInputMessages>;
};

/** Button that decrements the value on click and repeats while held. */
export function NumberInputDecrement({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: NumberInputDecrementProps) {
  const t = useMessages("number-input", numberInputMessages, labels);

  return (
    <UiNumberInputDecrement
      {...props}
      aria-label={ariaLabel ?? t("decrement")}
      className={withClasses(className, STEP_BUTTON_CLASS, "rounded-s-full border-e border-border")}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <Minus className="size-3.5" aria-hidden="true" />
        )
      }
    </UiNumberInputDecrement>
  );
}

export type NumberInputIncrementProps = ComponentProps<
  typeof UiNumberInputIncrement
> & {
  /** Localized accessible label overrides for the increment button. */
  labels?: Partial<typeof numberInputMessages>;
};

/** Button that increments the value on click and repeats while held. */
export function NumberInputIncrement({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: NumberInputIncrementProps) {
  const t = useMessages("number-input", numberInputMessages, labels);

  return (
    <UiNumberInputIncrement
      {...props}
      aria-label={ariaLabel ?? t("increment")}
      className={withClasses(className, STEP_BUTTON_CLASS, "rounded-e-full border-s border-border")}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <Plus className="size-3.5" aria-hidden="true" />
        )
      }
    </UiNumberInputIncrement>
  );
}

export type NumberInputScrubAreaProps = ComponentProps<
  typeof UiNumberInputScrubArea
>;

/** Draggable scrub handle that adjusts the numeric value as the pointer moves. */
export function NumberInputScrubArea({
  className,
  ...props
}: NumberInputScrubAreaProps) {
  return (
    <UiNumberInputScrubArea
      {...props}
      className={withClasses(
        className,
        "inline-flex w-fit cursor-ew-resize select-none items-center gap-1.5 text-sm font-medium text-foreground",
        "transition-colors duration-150 ease-[var(--ease-fader-out)]",
        "data-[orientation=vertical]:cursor-ns-resize data-[scrubbing]:text-fader-accent data-[disabled]:cursor-not-allowed data-[disabled]:opacity-55",
      )}
    />
  );
}

export type NumberInputScrubAreaCursorProps = ComponentProps<
  typeof UiNumberInputScrubAreaCursor
>;

/** Floating replacement cursor rendered in `document.body` while pointer lock is active. */
export function NumberInputScrubAreaCursor({
  className,
  children,
  ...props
}: NumberInputScrubAreaCursorProps) {
  return (
    <UiNumberInputScrubAreaCursor
      {...props}
      className={withClasses(
        className,
        "pointer-events-none fixed top-0 left-0 z-50 -ms-2.5 -mt-2.5 inline-flex size-5 items-center justify-center text-foreground drop-shadow-xs",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <MoveHorizontal className="size-4" aria-hidden="true" />
        )
      }
    </UiNumberInputScrubAreaCursor>
  );
}
