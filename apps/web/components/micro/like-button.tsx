"use client";

import { createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Heart } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useRef } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for LikeButton. */
export const likeButtonMessages = {
  like: "Like",
};

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300] as const;

type LikePrimitiveOptions = {
  liked?: boolean;
  defaultLiked?: boolean;
  disabled?: boolean;
  onLikedChange?: (liked: boolean) => void;
};

const likeButtonPrimitive = definePrimitive({
  name: "like-button",
  options: {
    liked: "boolean",
    defaultLiked: "boolean",
    disabled: "boolean",
    onLikedChange: "callback",
  },
  controlled: ["liked", "disabled"],
  state: (options: LikePrimitiveOptions) => ({
    liked: options.liked ?? options.defaultLiked ?? false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: LikePrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.liked !== undefined ? { liked: options.liked } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const setLiked = (next: boolean, event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Like button is disabled.");
      }
      change("liked", next, { reason: "press", event });
    };
    return {
      setLiked,
      toggle: (event?: Event) => setLiked(!context.store.get().liked, event),
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ liked: state.liked, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.liked),
        disabled: state.disabled ? "" : undefined,
        "data-liked": state.liked ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
  agent: {
    actions: ["toggle", "setLiked"],
  },
});

const { Root: LikeRoot } = createParts(likeButtonPrimitive, { root: "button" });

export type LikeButtonProps = Omit<ComponentProps<"button">, "onChange" | "children"> & {
  /** Controlled liked state. */
  liked?: boolean;
  /** Initial uncontrolled liked state. Default: false */
  defaultLiked?: boolean;
  /** Optional count shown beside the heart. Uncontrolled, it shows 1 more while liked; with `defaultLiked` it already includes that like, so it shows 1 less while not liked. With `liked` set it is shown as given, so update both together. */
  count?: number;
  /** Play synthesized sound cues on toggle. Default: false */
  sound?: boolean;
  /** Callback fired whenever the liked state changes. */
  onLikedChange?: (liked: boolean) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof likeButtonMessages>;
};

/**
 * Tactile favorite/like micro-interaction with spring heart pop, radial spark burst,
 * rolling count transition, and UI SDK agent operability.
 */
export function LikeButton({
  liked,
  defaultLiked,
  count,
  sound = false,
  disabled = false,
  onLikedChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: LikeButtonProps) {
  const t = useMessages("like-button", likeButtonMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });
  const initialLikedRef = useRef(Boolean(defaultLiked));
  const interactedRef = useRef(false);

  return (
    <LikeRoot
      {...props}
      liked={liked}
      defaultLiked={liked === undefined ? defaultLiked : undefined}
      disabled={disabled}
      onLikedChange={(next) => {
        interactedRef.current = true;
        if (sound) {
          if (next) playConfirm({ pitch: 1.08 });
          else playTick({ pitch: 0.85 });
        }
        onLikedChange?.(next);
      }}
      className={cn(
        "group/like relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 rounded-full text-sm font-medium text-foreground",
        CHIP,
        // With a count it is a pill; without one it is a circle, and on touch
        // screens it keeps the 46 px wide hit area it had before it became
        // 36 px wide.
        typeof count === "number"
          ? "h-9 px-4"
          : "size-9 px-0 any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-y-0 any-pointer-coarse:before:-inset-x-1.5",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "data-[liked]:border-fader-accent/55 data-[liked]:bg-fader-accent/10 data-[liked]:text-fader-accent",
        hoverCapable && "hover:border-border-strong hover:bg-surface-2 data-[liked]:hover:bg-fader-accent/15",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      {(state) => {
        const displayCount =
          typeof count === "number"
            ? liked !== undefined
              ? count
              : count + (state.liked ? 1 : 0) - (initialLikedRef.current ? 1 : 0)
            : null;
        return (
          <>
            <span className="sr-only">{ariaLabel ?? t("like")}</span>
            <span className="relative inline-flex size-4 items-center justify-center" aria-hidden="true">
              {!reduced ? (
                <AnimatePresence initial={false}>
                  {state.liked && interactedRef.current
                    ? SPARK_ANGLES.map((angle) => {
                        const rad = (angle * Math.PI) / 180;
                        const x = Math.cos(rad) * 14;
                        const y = Math.sin(rad) * 14;
                        return (
                          <motion.span
                            key={angle}
                            initial={{ opacity: 0.9, scale: 0.4, x: 0, y: 0 }}
                            animate={{ opacity: 0, scale: 1, x, y }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.42, ease: EASE_OUT }}
                            className="pointer-events-none absolute size-1 rounded-full bg-fader-accent"
                          />
                        );
                      })
                    : null}
                </AnimatePresence>
              ) : null}
              <motion.span
                initial={false}
                animate={
                  reduced
                    ? undefined
                    : { scale: state.liked && interactedRef.current ? [1, 1.28, 1] : 1 }
                }
                transition={
                  state.liked && interactedRef.current
                    ? { duration: 0.32, times: [0, 0.45, 1], ease: EASE_OUT }
                    : { duration: 0.16, ease: EASE_OUT }
                }
                className="inline-flex"
              >
                <Heart
                  className={cn(
                    "size-4 transition-colors duration-150",
                    state.liked ? "fill-fader-accent text-fader-accent" : "text-muted-foreground",
                  )}
                />
              </motion.span>
            </span>
            {displayCount !== null ? (
              <span className="relative inline-flex h-5 min-w-[2ch] items-center justify-center overflow-hidden tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={displayCount}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: state.liked ? 8 : -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: state.liked ? -8 : 8 }}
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
    </LikeRoot>
  );
}
