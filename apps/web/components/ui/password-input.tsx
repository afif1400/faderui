"use client";

import { announce } from "@ui-sdk/core";
import {
  createPasswordInputController,
  type InputValueChangeReason,
  type PasswordInputController,
  type PasswordInputState,
  type PasswordInputVisibleChangeReason,
  PasswordInput as UiPasswordInput,
  PasswordInputControl as UiPasswordInputControl,
  PasswordInputToggle as UiPasswordInputToggle,
} from "@ui-sdk/react/password-input";
import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useCallback, useEffect } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createPasswordInputController };
export type {
  InputValueChangeReason,
  PasswordInputController,
  PasswordInputState,
  PasswordInputVisibleChangeReason,
};

export type PasswordInputSize = "sm" | "md" | "lg";

/** Default English labels for PasswordInput controls. */
export const passwordInputMessages = {
  show: "Show password",
  capsLock: "Caps Lock is on",
};

// The end padding puts the 24 px reveal circle concentric with the pill's rounded end.
const SIZE_CLASSES: Record<PasswordInputSize, string> = {
  sm: "h-8 rounded-full ps-3.5 pe-0.75 text-xs",
  md: "h-9 rounded-full ps-4 pe-1.25 text-sm",
  lg: "h-11 rounded-full ps-5 pe-2.25 text-sm",
};

export type PasswordInputProps = ComponentProps<typeof UiPasswordInput> & {
  /** Control height and corner radius preset. Default: "md" */
  size?: PasswordInputSize;
  /** Play the mechanical tick sound when toggling visibility. Default: false */
  sound?: boolean;
};

/**
 * Password field built on `@ui-sdk/react/password-input` with caret-preserving
 * visibility toggle, Caps Lock state, and automatic hide on form submission.
 */
export function PasswordInput({
  size = "md",
  sound = false,
  value,
  defaultValue,
  visible,
  defaultVisible,
  onVisibleChange,
  className,
  ...props
}: PasswordInputProps) {
  const playTick = useSound(tickSound, { enabled: sound });

  const handleVisibleChange = useCallback<
    NonNullable<PasswordInputProps["onVisibleChange"]>
  >(
    (next, details) => {
      onVisibleChange?.(next, details);
      if (details.canceled) return;
      if (sound && details.reason === "toggle-press") {
        playTick();
      }
    },
    [onVisibleChange, playTick, sound],
  );

  return (
    <UiPasswordInput
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      visible={visible}
      defaultVisible={visible === undefined ? defaultVisible : undefined}
      onVisibleChange={handleVisibleChange}
      className={withClasses(
        className,
        "group/password flex w-full items-center gap-1.5 border border-border bg-card text-foreground shadow-xs",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
        "data-[capslock]:border-warning data-[capslock]:focus-within:ring-warning/25",
        "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:focus-within:ring-destructive/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
        SIZE_CLASSES[size],
      )}
    />
  );
}

export type PasswordInputControlProps = ComponentProps<
  typeof UiPasswordInputControl
>;

/** Native password/text input rendered inside `PasswordInput`. */
export function PasswordInputControl({
  className,
  ...props
}: PasswordInputControlProps) {
  return (
    <UiPasswordInputControl
      {...props}
      className={withClasses(
        className,
        "h-full w-full min-w-0 flex-1 bg-transparent pointer-coarse:text-base text-foreground outline-none",
        "placeholder:text-muted-foreground/75 disabled:cursor-not-allowed",
        // Safari draws boxes for the dots of a field that has a value before a web font arrives,
        // and keeps them until the next redraw. The system font is always there.
        "[&[type=password]:not(:placeholder-shown)]:font-[family-name:system-ui]",
      )}
    />
  );
}

export type PasswordInputToggleProps = ComponentProps<
  typeof UiPasswordInputToggle
> & {
  /** Localized overrides for the toggle's accessible name (`show`) and for what screen readers hear when Caps Lock is on while typing (`capsLock`). */
  labels?: Partial<typeof passwordInputMessages>;
};

/** Has screen readers read `message` each time Caps Lock turns on in the field. */
function CapsLockAnnouncement({ on, message }: { on: boolean; message: string }) {
  useEffect(() => {
    if (on) announce(message);
  }, [on, message]);

  return null;
}

/** Toggle button that reveals or hides the password while preserving caret position. */
export function PasswordInputToggle({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: PasswordInputToggleProps) {
  const t = useMessages("password-input", passwordInputMessages, labels);

  return (
    <UiPasswordInputToggle
      {...props}
      aria-label={ariaLabel ?? t("show")}
      className={withClasses(
        className,
        "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
        "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-40 data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    >
      {(state) => (
        <>
          <CapsLockAnnouncement on={state.capsLock} message={t("capsLock")} />
          {children !== undefined ? (
            typeof children === "function" ? (
              children(state)
            ) : (
              children
            )
          ) : state.visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </>
      )}
    </UiPasswordInputToggle>
  );
}
