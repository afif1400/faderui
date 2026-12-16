"use client";

import { Label as UiLabel } from "@ui-sdk/react/label";
import type { ComponentProps } from "react";
import { withClasses } from "@/lib/with-classes";

export type LabelSize = "sm" | "md";

export type LabelProps = ComponentProps<typeof UiLabel> & {
  /** Text scale for compact or standard form layouts. Default: "md" */
  size?: LabelSize;
  /** Render a visual required marker beside the label text. Default: false */
  required?: boolean;
};

/**
 * Accessible control label built on `@ui-sdk/react/label`.
 * Names any UI SDK control by `htmlFor` (including switches, sliders, and radio groups) and moves focus on click.
 */
export function Label({
  size = "md",
  required = false,
  className,
  children,
  ...props
}: LabelProps) {
  return (
    <UiLabel
      {...props}
      className={withClasses(
        className,
        "inline-flex select-none items-center gap-1 font-medium text-foreground transition-colors",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        size === "sm" ? "text-xs leading-4" : "text-sm leading-5",
      )}
    >
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {required ? (
            <span aria-hidden="true" className="text-fader-accent">
              *
            </span>
          ) : null}
        </>
      )}
    </UiLabel>
  );
}
