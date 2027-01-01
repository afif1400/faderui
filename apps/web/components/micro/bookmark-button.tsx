"use client";

import { createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Bookmark } from "lucide-react";
import { motion } from "motion/react";
import { type ComponentProps, type ReactNode, useRef } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for BookmarkButton. */
export const bookmarkButtonMessages = {
  bookmark: "Bookmark",
  bookmarked: "Bookmarked",
};

type BookmarkPrimitiveOptions = {
  bookmarked?: boolean;
  defaultBookmarked?: boolean;
  disabled?: boolean;
  onBookmarkedChange?: (bookmarked: boolean) => void;
};

const bookmarkButtonPrimitive = definePrimitive({
  name: "bookmark-button",
  options: {
    bookmarked: "boolean",
    defaultBookmarked: "boolean",
    disabled: "boolean",
    onBookmarkedChange: "callback",
  },
  controlled: ["bookmarked", "disabled"],
  state: (options: BookmarkPrimitiveOptions) => ({
    bookmarked: options.bookmarked ?? options.defaultBookmarked ?? false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: BookmarkPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.bookmarked !== undefined ? { bookmarked: options.bookmarked } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const setBookmarked = (next: boolean, event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Bookmark button is disabled.");
      }
      change("bookmarked", next, { reason: "press", event });
    };
    return {
      setBookmarked,
      toggle: (event?: Event) => setBookmarked(!context.store.get().bookmarked, event),
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ bookmarked: state.bookmarked, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.bookmarked),
        disabled: state.disabled ? "" : undefined,
        "data-bookmarked": state.bookmarked ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
  agent: {
    actions: ["toggle", "setBookmarked"],
  },
});

const { Root: BookmarkRoot } = createParts(bookmarkButtonPrimitive, { root: "button" });

export type BookmarkButtonVariant = "outline" | "ghost";
export type BookmarkButtonSize = "sm" | "md";

export type BookmarkButtonProps = Omit<ComponentProps<"button">, "onChange"> & {
  /** Controlled bookmarked state. */
  bookmarked?: boolean;
  /** Initial uncontrolled bookmarked state. Default: false */
  defaultBookmarked?: boolean;
  /** Visual surface style of the button. Default: "outline" */
  variant?: BookmarkButtonVariant;
  /** Control dimensions. Default: "md" */
  size?: BookmarkButtonSize;
  /** Play synthesized sound cues on toggle. Default: false */
  sound?: boolean;
  /** Callback invoked whenever the bookmarked state changes. */
  onBookmarkedChange?: (bookmarked: boolean) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof bookmarkButtonMessages>;
  /** Optional visible label shown beside the animated bookmark ribbon. */
  children?: ReactNode;
};

/**
 * Spring bookmark ribbon toggle with controlled or uncontrolled state, optional Web Audio cues,
 * reduced-motion fallback, and UI SDK agent actions.
 */
export function BookmarkButton({
  bookmarked,
  defaultBookmarked,
  variant = "outline",
  size = "md",
  sound = false,
  disabled = false,
  onBookmarkedChange,
  labels,
  children,
  className,
  "aria-label": ariaLabel,
  ...props
}: BookmarkButtonProps) {
  const t = useMessages("bookmark-button", bookmarkButtonMessages, labels);
  const { reduced } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });
  const interactedRef = useRef(false);

  return (
    <BookmarkRoot
      {...props}
      bookmarked={bookmarked}
      defaultBookmarked={bookmarked === undefined ? defaultBookmarked : undefined}
      disabled={disabled}
      onBookmarkedChange={(next) => {
        interactedRef.current = true;
        if (sound) {
          if (next) playConfirm({ pitch: 1.04 });
          else playTick({ pitch: 0.88 });
        }
        onBookmarkedChange?.(next);
      }}
      aria-label={ariaLabel ?? (children ? undefined : t("bookmark"))}
      className={cn(
        "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 border font-medium",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        variant === "outline" &&
          `text-foreground data-[bookmarked]:border-fader-accent/55 data-[bookmarked]:bg-fader-accent/10 data-[bookmarked]:text-fader-accent ${CHIP}`,
        variant === "ghost" &&
          "border-transparent bg-transparent text-muted-foreground data-[bookmarked]:bg-fader-accent/10 data-[bookmarked]:text-fader-accent",
        hoverCapable &&
          (variant === "outline"
            ? "hover:border-border-strong hover:bg-surface-2 data-[bookmarked]:hover:bg-fader-accent/15"
            : "hover:bg-surface-2 hover:text-foreground data-[bookmarked]:hover:bg-fader-accent/15"),
        children
          ? size === "sm"
            ? "h-8 rounded-full px-3.5 text-xs"
            : "h-9 rounded-full px-4 text-sm"
          : size === "sm"
            ? "size-8 rounded-full"
            : "size-9 rounded-full",
        className,
      )}
    >
      {(state) => (
        <>
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={
              reduced
                ? undefined
                : state.bookmarked && interactedRef.current
                  ? { scaleY: [1, 1.24, 0.94, 1], y: [0, -2, 0.5, 0] }
                  : { scaleY: 1, y: 0 }
            }
            transition={
              state.bookmarked && interactedRef.current
                ? { duration: 0.34, times: [0, 0.4, 0.72, 1], ease: EASE_OUT }
                : { duration: 0.16, ease: EASE_OUT }
            }
            className="inline-flex origin-top items-center justify-center"
          >
            <Bookmark
              className={cn(
                "size-4 transition-colors duration-150",
                state.bookmarked ? "fill-fader-accent text-fader-accent" : "text-muted-foreground",
              )}
            />
          </motion.span>
          {children ? <span>{children}</span> : null}
          <span className="sr-only" aria-live="polite">
            {state.bookmarked ? t("bookmarked") : ""}
          </span>
        </>
      )}
    </BookmarkRoot>
  );
}
