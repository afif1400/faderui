"use client";

import { createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ChevronDown, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for DisclosureChevron. */
export const disclosureChevronMessages = {
  toggle: "Toggle details",
};

type DisclosurePrimitiveOptions = {
  expanded?: boolean;
  defaultExpanded?: boolean;
  disabled?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

const disclosureChevronPrimitive = definePrimitive({
  name: "disclosure-chevron",
  options: {
    expanded: "boolean",
    defaultExpanded: "boolean",
    disabled: "boolean",
    onExpandedChange: "callback",
  },
  controlled: ["expanded", "disabled"],
  state: (options: DisclosurePrimitiveOptions) => ({
    expanded: options.expanded ?? options.defaultExpanded ?? false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: DisclosurePrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.expanded !== undefined ? { expanded: options.expanded } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const setExpanded = (next: boolean, event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Disclosure trigger is disabled.");
      }
      change("expanded", next, { reason: "press", event });
    };
    return {
      setExpanded,
      toggle: (event?: Event) => setExpanded(!context.store.get().expanded, event),
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ expanded: state.expanded, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        "aria-expanded": String(state.expanded),
        disabled: state.disabled ? "" : undefined,
        "data-expanded": state.expanded ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
  agent: {
    actions: ["toggle", "setExpanded"],
  },
});

const { Root: DisclosureRoot } = createParts(disclosureChevronPrimitive, { root: "button" });

export type DisclosureChevronDirection = "down" | "right";
export type DisclosureChevronVariant = "ghost" | "outline";

export type DisclosureChevronProps = Omit<ComponentProps<"button">, "onChange"> & {
  /** Controlled expanded state of the disclosure trigger. */
  expanded?: boolean;
  /** Initial uncontrolled expanded state. Default: false */
  defaultExpanded?: boolean;
  /** Resting orientation of the chevron icon. Default: "down" */
  direction?: DisclosureChevronDirection;
  /** Placement of the rotating chevron relative to the label. Default: "end" */
  chevronPosition?: "start" | "end";
  /** Visual surface style of the trigger button. Default: "ghost" */
  variant?: DisclosureChevronVariant;
  /** Optional ID of the controlled content region wired to `aria-controls`. */
  controls?: string;
  /** Play a subtle synthesized tick on expand and collapse. Default: false */
  sound?: boolean;
  /** Callback fired whenever the expanded state changes. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof disclosureChevronMessages>;
  /** Visible trigger label rendered alongside the chevron. */
  children?: ReactNode;
};

/**
 * Animated disclosure trigger button with spring-rotated chevron, `aria-expanded` state,
 * optional sound cues, and UI SDK agent actions.
 */
export function DisclosureChevron({
  expanded,
  defaultExpanded,
  direction = "down",
  chevronPosition = "end",
  variant = "ghost",
  controls,
  sound = false,
  disabled = false,
  onExpandedChange,
  labels,
  children,
  className,
  "aria-label": ariaLabel,
  "aria-controls": ariaControls,
  ...props
}: DisclosureChevronProps) {
  const t = useMessages("disclosure-chevron", disclosureChevronMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playTick = useSound(tickSound, { enabled: sound });
  const expandedAngle = direction === "down" ? 180 : 90;

  return (
    <DisclosureRoot
      {...props}
      expanded={expanded}
      defaultExpanded={expanded === undefined ? defaultExpanded : undefined}
      aria-controls={controls ?? ariaControls}
      disabled={disabled}
      onExpandedChange={(next) => {
        if (sound) playTick({ pitch: next ? 1.06 : 0.92 });
        onExpandedChange?.(next);
      }}
      aria-label={ariaLabel ?? (children ? undefined : t("toggle"))}
      className={cn(
        "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 rounded-full border text-sm font-medium text-foreground",
        // With a label it is a pill; without one it is a circle, and on touch
        // screens it keeps the 42 px wide hit area it had before it became
        // 36 px wide.
        children
          ? "h-9 px-4"
          : "relative size-9 px-0 any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-y-0 any-pointer-coarse:before:-inset-x-1",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        variant === "outline" && CHIP,
        variant === "ghost" && "border-transparent bg-transparent",
        hoverCapable &&
          (variant === "outline"
            ? "hover:border-border-strong hover:bg-surface-2"
            : "hover:bg-surface-2"),
        className,
      )}
    >
      {(state) => {
        const icon = (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ rotate: state.expanded ? expandedAngle : 0 }}
            transition={reduced ? { duration: 0 } : swap}
            className="inline-flex shrink-0 items-center justify-center text-muted-foreground"
          >
            {direction === "down" ? (
              <ChevronDown className="size-4" />
            ) : (
              <ChevronRight className="size-4" />
            )}
          </motion.span>
        );
        return (
          <>
            {chevronPosition === "start" ? icon : null}
            {children ? <span>{children}</span> : null}
            {chevronPosition === "end" ? icon : null}
          </>
        );
      }}
    </DisclosureRoot>
  );
}
