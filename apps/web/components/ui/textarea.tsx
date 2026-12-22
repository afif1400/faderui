"use client";

import {
  createInputController,
  type InputController,
  type InputValueChangeReason,
  Textarea as UiTextarea,
  type TextareaState,
  type TextareaSubmitDetails,
} from "@ui-sdk/react/textarea";
import type { ComponentProps } from "react";
import { withClasses } from "@/lib/with-classes";

export { createInputController };
export type {
  InputController,
  InputValueChangeReason,
  TextareaState,
  TextareaSubmitDetails,
};

export type TextareaSize = "sm" | "md" | "lg";
export type TextareaResize = "none" | "vertical" | "both";

// A textarea grows past one line, so it is never a pill: rounded-2xl is close to the 16 to
// 22 px curve of the pill inputs beside it, and the side padding matches Input so the text
// lines up in a form.
const SIZE_CLASSES: Record<TextareaSize, string> = {
  sm: "min-h-20 rounded-2xl px-3.5 py-2 text-xs leading-5",
  md: "min-h-24 rounded-2xl px-4 py-2 text-sm leading-5",
  lg: "min-h-32 rounded-2xl px-5 py-2.5 text-sm leading-6",
};

const RESIZE_CLASSES: Record<TextareaResize, string> = {
  none: "resize-none",
  vertical: "resize-y",
  both: "resize",
};

export type TextareaProps = ComponentProps<typeof UiTextarea> & {
  /** Padding and typography scale preset. Default: "md" */
  size?: TextareaSize;
  /** Native drag-resize behavior when `autoResize` is off. Default: "vertical" */
  resize?: TextareaResize;
};

/**
 * Multi-line text input built on `@ui-sdk/react/textarea` with optional auto-resize,
 * submit shortcuts, Field wiring, and agent operability.
 */
export function Textarea({
  size = "md",
  resize = "vertical",
  autoResize,
  value,
  defaultValue,
  className,
  ...props
}: TextareaProps) {
  return (
    <UiTextarea
      {...props}
      autoResize={autoResize}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      className={withClasses(
        className,
        "w-full min-w-0 border border-border bg-card pointer-coarse:text-base pointer-coarse:leading-6 text-foreground shadow-xs outline-none",
        "placeholder:text-muted-foreground/75",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25",
        "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-55",
        "read-only:bg-surface-2/60",
        SIZE_CLASSES[size],
        autoResize ? "max-h-64 resize-none" : RESIZE_CLASSES[resize],
      )}
    />
  );
}
