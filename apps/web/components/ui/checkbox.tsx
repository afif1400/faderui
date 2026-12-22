"use client";

import {
  type CheckedState,
  Checkbox as UiCheckbox,
  CheckboxGroup as UiCheckboxGroup,
  CheckboxIndicator as UiCheckboxIndicator,
  createCheckboxController,
  createCheckboxGroupController,
} from "@ui-sdk/react/checkbox";
import { Check, Minus } from "lucide-react";
import type { ComponentProps } from "react";
import { useSound } from "@/lib/sound";
import { snapSound } from "@/lib/sounds/snap";
import { withClasses } from "@/lib/with-classes";

export { createCheckboxController, createCheckboxGroupController };
export type { CheckedState };

export type CheckboxSize = "sm" | "md";
export type CheckboxGroupOrientation = "vertical" | "horizontal";

export type CheckboxProps = ComponentProps<typeof UiCheckbox> & {
  /** Control box dimensions. Default: "md" */
  size?: CheckboxSize;
  /** Play the tactile snap sound when the checked state changes. Default: false */
  sound?: boolean;
};

/**
 * Animated checkbox built on `@ui-sdk/react/checkbox`.
 * Supports checked, unchecked, and indeterminate states with press spring feedback and reduced-motion safety.
 */
export function Checkbox({
  size = "md",
  sound = false,
  className,
  onCheckedChange,
  children,
  ...props
}: CheckboxProps) {
  const playSnap = useSound(snapSound, { enabled: sound });

  return (
    <UiCheckbox
      {...props}
      onCheckedChange={(checked, details) => {
        onCheckedChange?.(checked, details);
        if (details.canceled) return;
        if (sound) {
          playSnap({
            pitch: checked === true ? 1.08 : checked === "indeterminate" ? 0.96 : 0.86,
          });
        }
      }}
      className={withClasses(
        className,
        "group/checkbox relative inline-flex shrink-0 cursor-pointer items-center justify-center border border-border-strong bg-card text-fader-accent-foreground shadow-xs",
        "transition-[background-color,border-color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-foreground/40 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "data-[checked]:border-fader-accent data-[checked]:bg-fader-accent",
        "data-[indeterminate]:border-fader-accent data-[indeterminate]:bg-fader-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
        "data-[readonly]:cursor-default",
        // A finger gets a bigger target than the box it sees.
        "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2",
        size === "sm" ? "size-4 rounded-[5px]" : "size-5 rounded-md",
      )}
    >
      {children ?? <CheckboxIndicator size={size} />}
    </UiCheckbox>
  );
}

export type CheckboxIndicatorProps = ComponentProps<typeof UiCheckboxIndicator> & {
  /** Icon size matching the parent `Checkbox`. Default: "md" */
  size?: CheckboxSize;
};

/** Animated check or indeterminate dash indicator rendered inside `Checkbox`. */
export function CheckboxIndicator({
  size = "md",
  keepMounted,
  className,
  children,
  ...props
}: CheckboxIndicatorProps) {
  const iconClass = size === "sm" ? "size-3" : "size-3.5";

  return (
    <UiCheckboxIndicator
      {...props}
      keepMounted={keepMounted}
      className={withClasses(
        className,
        "pointer-events-none inline-flex items-center justify-center text-current",
        "[scale:1] opacity-100 transition-[opacity,scale] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)]",
        "data-starting-style:opacity-0 data-starting-style:[scale:0.55]",
        "data-ending-style:opacity-0 data-ending-style:[scale:0.55] data-ending-style:duration-100",
        "motion-reduce:transition-none motion-reduce:[scale:1]!",
        // `keepMounted` keeps the box's own icon in the page while unchecked, out of sight. Your own
        // children stay visible, since they may draw the unchecked state.
        keepMounted &&
          children === undefined &&
          "data-unchecked:opacity-0 data-unchecked:[scale:0.55]",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : state.indeterminate ? (
          <Minus aria-hidden="true" strokeWidth={2.75} className={iconClass} />
        ) : (
          <Check aria-hidden="true" strokeWidth={2.75} className={iconClass} />
        )
      }
    </UiCheckboxIndicator>
  );
}

export type CheckboxGroupProps<T extends string = string> = ComponentProps<
  typeof UiCheckboxGroup<T>
> & {
  /** Layout direction for grouped checkboxes. Default: "vertical" */
  orientation?: CheckboxGroupOrientation;
};

/** Groups multiple `Checkbox` controls under one shared value array and optional parent checkbox. */
export function CheckboxGroup<T extends string = string>({
  orientation = "vertical",
  className,
  ...props
}: CheckboxGroupProps<T>) {
  return (
    <UiCheckboxGroup<T>
      {...(props as ComponentProps<typeof UiCheckboxGroup<T>>)}
      className={withClasses(
        className,
        "flex",
        orientation === "horizontal" ? "flex-row flex-wrap items-center gap-4" : "flex-col gap-2.5",
        "data-[disabled]:opacity-60",
      )}
    />
  );
}
