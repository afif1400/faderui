"use client";

import { createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useRef } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { snapSound } from "@/lib/sounds/snap";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for ReactionPill. */
export const reactionPillMessages = {
  react: "React with {label}",
};

type ReactionPrimitiveOptions = {
  reacted?: boolean;
  defaultReacted?: boolean;
  disabled?: boolean;
  onReactedChange?: (reacted: boolean) => void;
};

const reactionPillPrimitive = definePrimitive({
  name: "reaction-pill",
  options: {
    reacted: "boolean",
    defaultReacted: "boolean",
    disabled: "boolean",
    onReactedChange: "callback",
  },
  controlled: ["reacted", "disabled"],
  state: (options: ReactionPrimitiveOptions) => ({
    reacted: options.reacted ?? options.defaultReacted ?? false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: ReactionPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.reacted !== undefined ? { reacted: options.reacted } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const setReacted = (next: boolean, event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Reaction pill is disabled.");
      }
      change("reacted", next, { reason: "press", event });
    };
    return {
      setReacted,
      toggle: (event?: Event) => setReacted(!context.store.get().reacted, event),
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ reacted: state.reacted, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.reacted),
        disabled: state.disabled ? "" : undefined,
        "data-reacted": state.reacted ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
  agent: {
    actions: ["toggle", "setReacted"],
  },
});

const { Root: ReactionRoot } = createParts(reactionPillPrimitive, { root: "button" });

export type ReactionPillProps = Omit<ComponentProps<"button">, "onChange" | "children"> & {
  /** Emoji or short glyph rendered inside the reaction chip. */
  emoji: string;
  /** Accessible name describing the reaction. */
  label: string;
  /** Optional count shown beside the emoji. Uncontrolled, it shows 1 more while reacted; with `defaultReacted` it already includes that reaction, so it shows 1 less while not reacted. With `reacted` set it is shown as given, so update both together. */
  count?: number;
  /** Controlled reacted state. */
  reacted?: boolean;
  /** Initial uncontrolled reacted state. Default: false */
  defaultReacted?: boolean;
  /** Play synthesized audio cues on toggle. Default: false */
  sound?: boolean;
  /** Callback fired whenever the reacted state changes. */
  onReactedChange?: (reacted: boolean) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof reactionPillMessages>;
};

/**
 * Compact toggleable reaction chip with spring emoji pop, rolling count transition,
 * optional sound cues, and UI SDK agent actions.
 */
export function ReactionPill({
  emoji,
  label,
  count,
  reacted,
  defaultReacted,
  sound = false,
  disabled = false,
  onReactedChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ReactionPillProps) {
  const t = useMessages("reaction-pill", reactionPillMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playSnap = useSound(snapSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });
  const initialReactedRef = useRef(Boolean(defaultReacted));
  const interactedRef = useRef(false);

  return (
    <ReactionRoot
      {...props}
      reacted={reacted}
      defaultReacted={reacted === undefined ? defaultReacted : undefined}
      disabled={disabled}
      onReactedChange={(next) => {
        interactedRef.current = true;
        if (sound) {
          if (next) playSnap({ pitch: 1.06 });
          else playTick({ pitch: 0.88 });
        }
        onReactedChange?.(next);
      }}
      className={cn(
        // Exception to the control shape rule: a control with no size prop is
        // md, but a reaction chip is compact by design, so it takes sm.
        "inline-flex h-8 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-foreground",
        CHIP,
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "data-[reacted]:border-fader-accent/55 data-[reacted]:bg-fader-accent/10 data-[reacted]:text-fader-accent",
        hoverCapable && "hover:border-border-strong hover:bg-surface-2 data-[reacted]:hover:bg-fader-accent/15",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      {(state) => {
        const displayCount =
          typeof count === "number"
            ? reacted !== undefined
              ? count
              : count + (state.reacted ? 1 : 0) - (initialReactedRef.current ? 1 : 0)
            : null;
        return (
          <>
            <span className="sr-only">{ariaLabel ?? t("react", { label })}</span>
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={
                reduced
                  ? undefined
                  : state.reacted && interactedRef.current
                    ? { scale: [1, 1.32, 1], rotate: [0, -8, 4, 0] }
                    : { scale: 1, rotate: 0 }
              }
              transition={
                state.reacted && interactedRef.current
                  ? { duration: 0.34, times: [0, 0.4, 0.72, 1], ease: EASE_OUT }
                  : { duration: 0.16, ease: EASE_OUT }
              }
              className="inline-flex text-sm leading-none"
            >
              {emoji}
            </motion.span>
            {displayCount !== null ? (
              <span className="relative inline-flex h-4 min-w-[1.5ch] items-center justify-center overflow-hidden tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={displayCount}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: state.reacted ? 7 : -7 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: state.reacted ? -7 : 7 }}
                    transition={swap}
                  >
                    {displayCount}
                  </motion.span>
                </AnimatePresence>
              </span>
            ) : null}
          </>
        );
      }}
    </ReactionRoot>
  );
}
