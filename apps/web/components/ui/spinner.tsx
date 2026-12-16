"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import type { ComponentProps, CSSProperties } from "react";
import { EASE_IN_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Default English labels for Spinner. */
export const spinnerMessages = {
  label: "Loading",
};

// UI SDK's Progress can be indeterminate, but it reports a range and an empty
// value for work that has neither. This says only what is true: something is
// pending, and what. A spinner is on the page exactly while that holds.
const spinnerPrimitive = definePrimitive({
  name: "spinner",
  state: () => ({ pending: true }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({ role: "status" }),
    label: slot({}),
  }),
  agent: { actions: [] },
});

const { Root: SpinnerRoot, Label: SpinnerLabel } = createParts(spinnerPrimitive, {
  root: "span",
  label: "span",
});

/** One full pass: every cap goes up and comes back down. */
const CYCLE_S = 1.9;
/** How long after its neighbour a cap sets off: long enough that the three are seldom level. */
const STEP_S = 0.3;

// A cap travels, rests at the end of its channel, travels back and rests again,
// the way a hand rides a desk. Under reduced motion nothing travels: the caps stand
// level, as three uneven ones are the usual icon for settings, and a light passes
// along them, a third of a cycle apart so that one is always lit. The rule travels
// with the component, as an installed copy has no page-wide reset, and it is the
// only switch: a server cannot know the setting, so markup must not depend on it.
const CAP_KEYFRAMES =
  "@keyframes faderui-spinner-cap{0%,78%,to{opacity:1;transform:translateY(var(--spinner-travel))}28%,50%{opacity:1;transform:translateY(calc(var(--spinner-travel)*-1))}}" +
  "@keyframes faderui-spinner-pulse{0%,to{opacity:1}50%{opacity:.2}}" +
  `@media (prefers-reduced-motion: reduce){.faderui-spinner-cap{animation-name:faderui-spinner-pulse !important;animation-duration:${CYCLE_S}s !important;animation-delay:calc((var(--spinner-turn)/3 - 1)*${CYCLE_S}s) !important;animation-iteration-count:infinite !important}}`;

// How strongly each cap shows where an app's own reset stops every animation: one
// frame of the passing light, so even that still glyph reads as loading.
const CAPS = [
  { name: "first", still: 1 },
  { name: "second", still: 0.55 },
  { name: "third", still: 0.25 },
] as const;

export type SpinnerSize = "sm" | "md" | "lg";

// Whole pixels at every size, so the caps stay round and the channels sharp.
const GLYPH_CLASSES: Record<SpinnerSize, { glyph: string; channel: string; rail: string; cap: string }> = {
  sm: {
    glyph: "h-4 gap-px [--spinner-travel:5px]",
    channel: "h-3.5 w-[5px]",
    rail: "w-px",
    cap: "h-1",
  },
  md: {
    glyph: "h-5 gap-0.5 [--spinner-travel:6px]",
    channel: "h-[18px] w-[5px]",
    rail: "w-px",
    cap: "h-[5px]",
  },
  lg: {
    glyph: "h-8 gap-1 [--spinner-travel:11px]",
    channel: "h-[30px] w-2",
    rail: "w-0.5",
    cap: "h-2",
  },
};

const LABEL_CLASSES: Record<SpinnerSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-sm",
};

export type SpinnerProps = Omit<ComponentProps<"span">, "children"> & {
  /** What is pending, read by screen readers and agents. Default: "Loading" */
  label?: string;
  /** Show the label beside the glyph instead of only to screen readers. Default: false */
  showLabel?: boolean;
  /** Glyph height: 16, 20 or 32 px. Default: "md" */
  size?: SpinnerSize;
  /** Localized label overrides. */
  labels?: Partial<typeof spinnerMessages>;
};

/**
 * Loading indicator drawn as three small faders whose caps ride up and down
 * one after another. Under reduced motion they stand level and light up in turn.
 */
export function Spinner({ label, showLabel = false, size = "md", labels, className, ...props }: SpinnerProps) {
  const t = useMessages("spinner", spinnerMessages, labels);
  const glyph = GLYPH_CLASSES[size];

  return (
    <SpinnerRoot
      {...props}
      className={cn("inline-flex shrink-0 items-center gap-2 align-middle font-medium", className)}
    >
      <style href="faderui-spinner" precedence="medium">
        {CAP_KEYFRAMES}
      </style>
      <span aria-hidden="true" className={cn("inline-flex shrink-0 items-center", glyph.glyph)}>
        {CAPS.map(({ name, still }, index) => {
          const cap: CSSProperties & { "--spinner-turn": number } = {
            "--spinner-turn": index,
            opacity: still,
            animation: `faderui-spinner-cap ${CYCLE_S}s cubic-bezier(${EASE_IN_OUT.join(", ")}) ${index * STEP_S - CYCLE_S}s infinite`,
          };
          return (
            <span key={name} className={cn("relative inline-flex items-center justify-center", glyph.channel)}>
              <span className={cn("absolute inset-y-0 rounded-full bg-current opacity-30", glyph.rail)} />
              <span
                className={cn("faderui-spinner-cap relative w-full rounded-full bg-current", glyph.cap)}
                style={cap}
              />
            </span>
          );
        })}
      </span>
      <SpinnerLabel className={showLabel ? LABEL_CLASSES[size] : "sr-only"}>{label ?? t("label")}</SpinnerLabel>
    </SpinnerRoot>
  );
}
