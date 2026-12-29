"use client";

import {
  createToolbarController,
  type ToolbarController,
  type ToolbarOrientation,
  type ToolbarState,
  Toolbar as UiToolbar,
  ToolbarButton as UiToolbarButton,
  ToolbarGroup as UiToolbarGroup,
  ToolbarInput as UiToolbarInput,
  ToolbarLink as UiToolbarLink,
  ToolbarSeparator as UiToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import type { ComponentProps } from "react";
import { CHIP, KEY } from "@/lib/material";
import { withClasses } from "@/lib/with-classes";

export { createToolbarController };
export type { ToolbarController, ToolbarOrientation, ToolbarState };

export type ToolbarButtonVariant = "ghost" | "outline" | "primary";

export type ToolbarProps = ComponentProps<typeof UiToolbar>;

/**
 * Roving-focus toolbar container built on `@ui-sdk/react/toolbar`.
 * Groups buttons, toggles, toggle groups, menus, inputs, and links under a single tab stop.
 */
export function Toolbar({ className, ...props }: ToolbarProps) {
  return (
    <UiToolbar
      {...props}
      className={withClasses(
        className,
        // On one 42 px row the 24 px curve is a full pill; it stays inside wrapped or vertical rows, where a pill would clip the end items.
        "inline-flex flex-wrap items-center gap-1 rounded-3xl border border-border bg-card p-1 text-card-foreground shadow-xs",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        "data-[disabled]:opacity-55",
      )}
    />
  );
}

export type ToolbarGroupProps = ComponentProps<typeof UiToolbarGroup>;

/** Semantic subgroup of related toolbar controls that can be disabled together. */
export function ToolbarGroup({ className, ...props }: ToolbarGroupProps) {
  return (
    <UiToolbarGroup
      {...props}
      className={withClasses(
        className,
        "inline-flex items-center gap-1",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        "data-[disabled]:opacity-50",
      )}
    />
  );
}

const BUTTON_VARIANT_CLASSES: Record<ToolbarButtonVariant, string> = {
  ghost:
    "border-transparent bg-transparent text-foreground hover:bg-surface-2 data-[open]:bg-surface-2",
  outline:
    `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`,
  primary:
    `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`,
};

export type ToolbarButtonProps = ComponentProps<typeof UiToolbarButton> & {
  /** Visual emphasis for the toolbar action button. Default: "ghost" */
  variant?: ToolbarButtonVariant;
};

/** Focusable button item inside `Toolbar` (also wraps `MenuTrigger` or `SelectTrigger` via `render`). */
export function ToolbarButton({
  variant = "ghost",
  className,
  ...props
}: ToolbarButtonProps) {
  return (
    <UiToolbarButton
      {...props}
      className={withClasses(
        className,
        "inline-flex h-8 min-w-8 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap",
        // A labelled button holding only an icon is a circle.
        "[&[aria-label]:has(>svg:only-child)]:w-8 [&[aria-label]:has(>svg:only-child)]:px-0",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-40 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:hover:bg-transparent data-[disabled]:active:scale-100",
        "[&_svg]:size-4",
        BUTTON_VARIANT_CLASSES[variant],
      )}
    />
  );
}

export type ToolbarLinkProps = ComponentProps<typeof UiToolbarLink>;

/** Anchor link participating in the parent `Toolbar`'s roving focus order. */
export function ToolbarLink({ className, ...props }: ToolbarLinkProps) {
  return (
    <UiToolbarLink
      {...props}
      className={withClasses(
        className,
        "inline-flex h-8 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-muted-foreground no-underline whitespace-nowrap",
        "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:hover:bg-transparent",
      )}
    />
  );
}

export type ToolbarInputProps = ComponentProps<typeof UiToolbarInput>;

/** Inline text input participating in the `Toolbar` focus ring, yielding arrow keys at caret edges. */
export function ToolbarInput({ className, ...props }: ToolbarInputProps) {
  return (
    <UiToolbarInput
      {...props}
      className={withClasses(
        className,
        "h-8 w-36 min-w-0 rounded-full border border-border bg-background px-3.5 text-sm pointer-coarse:text-base text-foreground outline-none",
        "placeholder:text-muted-foreground/75",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-50",
      )}
    />
  );
}

export type ToolbarSeparatorProps = ComponentProps<typeof UiToolbarSeparator>;

/** Divider line oriented perpendicular to the parent `Toolbar`. */
export function ToolbarSeparator({ className, ...props }: ToolbarSeparatorProps) {
  return (
    <UiToolbarSeparator
      {...props}
      className={withClasses(
        className,
        "shrink-0 bg-border",
        "data-[orientation=vertical]:mx-0.5 data-[orientation=vertical]:h-5 data-[orientation=vertical]:w-px",
        "data-[orientation=horizontal]:my-0.5 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full",
      )}
    />
  );
}
