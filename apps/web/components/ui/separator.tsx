"use client";

import {
  Separator as UiSeparator,
  type SeparatorOrientation,
} from "@ui-sdk/react/separator";
import type { ComponentProps } from "react";
import { withClasses } from "@/lib/with-classes";

export type { SeparatorOrientation };

export type SeparatorTone = "subtle" | "strong";

export type SeparatorProps = ComponentProps<typeof UiSeparator> & {
  /** Contrast level of the dividing rule. Default: "subtle" */
  tone?: SeparatorTone;
};

/**
 * Accessible horizontal or vertical dividing rule built on `@ui-sdk/react/separator`.
 * Announces `role="separator"` with `aria-orientation`, or hides from assistive tech when `decorative` is set.
 */
export function Separator({
  tone = "subtle",
  className,
  ...props
}: SeparatorProps) {
  return (
    <UiSeparator
      {...props}
      className={withClasses(
        className,
        "shrink-0",
        tone === "strong" ? "bg-border-strong" : "bg-border",
        "data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full",
        "data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
      )}
    />
  );
}
