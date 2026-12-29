"use client";

import { Button as UiButton } from "@ui-sdk/react/button";
import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { CHIP, KEY, KEY_RED, LIT } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { withClasses } from "@/lib/with-classes";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`,
  secondary:
    `border-border bg-secondary text-secondary-foreground hover:border-border-strong hover:bg-surface-3 ${LIT}`,
  outline:
    `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`,
  ghost:
    "border-transparent bg-transparent text-foreground hover:bg-surface-2",
  destructive:
    `border-transparent bg-destructive text-white hover:bg-destructive/90 dark:bg-[#dc2626] dark:hover:bg-[#b91c1c] ${KEY_RED}`,
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-full px-3.5 text-xs",
  md: "h-9 gap-2 rounded-full px-4 text-sm",
  lg: "h-11 gap-2 rounded-full px-5 text-sm",
  icon: "size-9 rounded-full p-0",
};

export type ButtonProps = Omit<ComponentProps<typeof UiButton>, "focusableWhenDisabled"> & {
  /**
   * Keeps a disabled button in the tab order with `aria-disabled` instead of the native attribute,
   * so it can hold focus while it becomes disabled. Presses still do nothing, and a disabled button
   * ignores the pointer, so a tooltip on it opens from keyboard focus and not from hover.
   * @defaultValue false
   */
  focusableWhenDisabled?: boolean;
  /** Visual emphasis of the button. Default: "primary" */
  variant?: ButtonVariant;
  /** Control height and padding preset. Default: "md" */
  size?: ButtonSize;
  /** Play the tactile click sound on every press: pointer, keyboard, or agent. Default: false */
  sound?: boolean;
};

/**
 * Animated, agent-operable button built on `@ui-sdk/react/button`.
 * Automatically enters a non-reentrant pending state when `onClick` returns a Promise.
 */
export function Button({
  variant = "primary",
  size = "md",
  sound = false,
  className,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const playClick = useSound(clickSound, { enabled: sound });

  return (
    <UiButton
      {...props}
      onClick={(event, details) => {
        if (sound) playClick();
        return onClick?.(event, details);
      }}
      className={withClasses(
        className,
        "group/button relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45 data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
        "data-[pending]:cursor-wait data-[pending]:opacity-85",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
      )}
    >
      {(state) => (
        <>
          <Loader2
            aria-hidden="true"
            className="hidden size-4 shrink-0 animate-spin motion-reduce:animate-none group-data-[pending]/button:inline-block"
          />
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </UiButton>
  );
}
