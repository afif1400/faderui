"use client";

import {
  createOTPInputController,
  type OTPInputController,
  type OTPInputPattern,
  type OTPInputSlotData,
  type OTPInputSlotState,
  type OTPInputState,
  type OTPInputValueChangeReason,
  OTPInput as UiOTPInput,
  OTPInputGroup as UiOTPInputGroup,
  OTPInputSeparator as UiOTPInputSeparator,
  OTPInputSlot as UiOTPInputSlot,
} from "@ui-sdk/react/otp-input";
import { Minus } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
} from "react";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createOTPInputController };
export type {
  OTPInputController,
  OTPInputPattern,
  OTPInputSlotData,
  OTPInputSlotState,
  OTPInputState,
  OTPInputValueChangeReason,
};

export type OTPInputSize = "sm" | "md" | "lg";

const OTPSizeContext = createContext<OTPInputSize>("md");

const SLOT_SIZE_CLASSES: Record<OTPInputSize, string> = {
  sm: "h-8 w-8 text-xs first:rounded-s-lg last:rounded-e-lg",
  md: "h-9 w-9 text-sm first:rounded-s-lg last:rounded-e-lg",
  lg: "h-11 w-11 text-base first:rounded-s-xl last:rounded-e-xl",
};

// Slots sit on the shared control scale (32 / 36 / 44 px). The native input that takes taps
// covers the root, so md and lg pad it back to the 40 / 48 px tap height they had before, and
// a matching negative margin keeps that padding out of the layout.
const ROOT_SIZE_CLASSES: Record<OTPInputSize, string> = {
  sm: "",
  md: "-my-0.5 py-0.5",
  lg: "-my-0.5 py-0.5",
};

export type OTPInputProps = ComponentProps<typeof UiOTPInput> & {
  /** Shared slot dimensions and typography scale. Default: "md" */
  size?: OTPInputSize;
  /** Play subtle tick and confirm sounds as slots fill and complete. Default: false */
  sound?: boolean;
};

/**
 * One-time code input built on `@ui-sdk/react/otp-input` backed by a single native
 * input for paste, autofill, undo, and native form validation.
 */
export function OTPInput({
  size = "md",
  sound = false,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  className,
  ...props
}: OTPInputProps) {
  const playTick = useSound(tickSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });

  const handleValueChange = useCallback<
    NonNullable<OTPInputProps["onValueChange"]>
  >(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (sound && details.reason === "input-change") {
        playTick();
      }
    },
    [onValueChange, playTick, sound],
  );

  const handleValueCommit = useCallback<
    NonNullable<OTPInputProps["onValueCommit"]>
  >(
    (next, details) => {
      if (sound) playConfirm();
      onValueCommit?.(next, details);
    },
    [onValueCommit, playConfirm, sound],
  );

  return (
    <OTPSizeContext.Provider value={size}>
      <UiOTPInput
        {...props}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        className={withClasses(
          className,
          "group/otp relative inline-flex items-center gap-2",
          ROOT_SIZE_CLASSES[size],
          "data-[disabled]:opacity-55",
        )}
      />
    </OTPSizeContext.Provider>
  );
}

export type OTPInputGroupProps = ComponentProps<typeof UiOTPInputGroup>;

/** Contiguous run of `OTPInputSlot` cells sharing outer rounded corners. */
export function OTPInputGroup({ className, ...props }: OTPInputGroupProps) {
  return (
    <UiOTPInputGroup
      {...props}
      className={withClasses(className, "inline-flex items-center")}
    />
  );
}

export type OTPInputSlotProps = ComponentProps<typeof UiOTPInputSlot>;

/** Individual character cell displaying its indexed code character and active caret. */
export function OTPInputSlot({
  className,
  children,
  ...props
}: OTPInputSlotProps) {
  const size = useContext(OTPSizeContext);

  return (
    <UiOTPInputSlot
      {...props}
      className={withClasses(
        className,
        "relative -ms-px flex shrink-0 items-center justify-center border border-border bg-card font-mono font-medium tabular-nums text-foreground shadow-xs select-none",
        "first:ms-0",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "data-[filled]:border-border-strong",
        "data-[active]:z-10 data-[active]:border-ring data-[active]:ring-2 data-[active]:ring-ring/25",
        "group-has-[input[aria-invalid=true]]/otp:border-destructive group-has-[input[aria-invalid=true]]/otp:data-[active]:ring-destructive/25",
        "data-[disabled]:bg-surface-2",
        SLOT_SIZE_CLASSES[size],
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
          <>
            {state.char}
            {state.hasFakeCaret ? (
              <span
                aria-hidden="true"
                className="pointer-events-none h-4 w-px animate-pulse bg-fader-accent motion-reduce:animate-none"
              />
            ) : null}
          </>
        )
      }
    </UiOTPInputSlot>
  );
}

export type OTPInputSeparatorProps = ComponentProps<typeof UiOTPInputSeparator>;

/** Visual separator placed between `OTPInputGroup` segments. */
export function OTPInputSeparator({
  className,
  children,
  ...props
}: OTPInputSeparatorProps) {
  return (
    <UiOTPInputSeparator
      {...props}
      className={withClasses(
        className,
        "inline-flex items-center justify-center text-muted-foreground select-none",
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
          <Minus className="size-3.5" aria-hidden="true" />
        )
      }
    </UiOTPInputSeparator>
  );
}
