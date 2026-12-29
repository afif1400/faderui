"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP, LIT, LIT_SHADOW } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for HoldToConfirm. */
export const holdToConfirmMessages = {
  action: "Hold to confirm",
  holding: "Keep holding to confirm",
  confirmed: "Confirmed",
  pending: "Confirming",
};

type HoldPrimitiveOptions = {
  durationMs?: number;
  resetMs?: number;
  disabled?: boolean;
  onHoldStart?: () => void;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
};

const holdToConfirmPrimitive = definePrimitive({
  name: "hold-to-confirm",
  options: {
    durationMs: "number",
    resetMs: "number",
    disabled: "boolean",
    onHoldStart: "callback",
    onConfirm: "action",
    onCancel: "callback",
  },
  controlled: ["holding", "confirmed", "disabled"],
  state: (options: HoldPrimitiveOptions) => ({
    holding: false,
    confirmed: false,
    pending: false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: HoldPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    let rejectPending: ((reason: Error) => void) | undefined;
    let destroyed = false;

    const clearHoldTimer = () => {
      if (holdTimer !== undefined) {
        clearTimeout(holdTimer);
        holdTimer = undefined;
      }
    };

    const clearResetTimer = () => {
      if (resetTimer !== undefined) {
        clearTimeout(resetTimer);
        resetTimer = undefined;
      }
    };

    context.onDestroy(() => {
      destroyed = true;
      clearHoldTimer();
      clearResetTimer();
      rejectPending?.(new Error("Hold to confirm button was unmounted."));
      rejectPending = undefined;
    });

    // Disabling mid-hold ends the hold here: a disabled button refuses the
    // release that would end it, so it would stay stuck in the holding state.
    context.onOptions(({ disabled }) => {
      if (!disabled || !context.store.get().holding) return;
      clearHoldTimer();
      context.store.set({ holding: false });
    });

    const confirm = async () => {
      const { disabled, resetMs = 1800, onConfirm } = context.options();
      if (disabled) {
        throw new Error("Hold to confirm button is disabled.");
      }
      if (context.store.get().pending) {
        throw new Error("Hold to confirm action is already in progress.");
      }
      clearHoldTimer();
      context.store.set({ holding: false, pending: true });
      try {
        const result = onConfirm?.();
        if (result && typeof (result as PromiseLike<void>).then === "function") {
          await new Promise<void>((resolve, reject) => {
            rejectPending = reject;
            Promise.resolve(result).then(
              () => {
                rejectPending = undefined;
                resolve();
              },
              (err) => {
                rejectPending = undefined;
                reject(err);
              },
            );
          });
        }
        if (destroyed) return;
        context.store.set({ confirmed: true, pending: false });
        clearResetTimer();
        if (resetMs > 0) {
          resetTimer = setTimeout(() => {
            if (!destroyed) context.store.set({ confirmed: false });
          }, resetMs);
        }
      } catch (err) {
        if (!destroyed) context.store.set({ pending: false });
        throw err;
      }
    };

    const cancel = () => {
      const { disabled, onCancel } = context.options();
      if (disabled) {
        throw new Error("Hold to confirm button is disabled.");
      }
      const wasHolding = context.store.get().holding;
      clearHoldTimer();
      if (wasHolding) {
        context.store.set({ holding: false });
        onCancel?.();
      }
    };

    const startHold = () => {
      const { disabled, durationMs = 1000, onHoldStart } = context.options();
      const current = context.store.get();
      if (disabled || current.pending || current.confirmed || current.holding) return;
      clearHoldTimer();
      context.store.set({ holding: true });
      onHoldStart?.();
      holdTimer = setTimeout(() => {
        if (!destroyed) void confirm().catch(() => {});
      }, Math.max(0, durationMs));
    };

    return {
      startHold,
      confirm,
      cancel,
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        holding: state.holding,
        confirmed: state.confirmed,
        pending: state.pending,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "aria-busy": state.pending ? "true" : undefined,
        "data-holding": state.holding ? "" : undefined,
        "data-confirmed": state.confirmed ? "" : undefined,
        "data-pending": state.pending ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { api }) => {
          if ((event as PointerEvent).button !== 0) return;
          api.startHold();
        },
        pointerup: (_event, { api, store }) => {
          if (store.get().holding) api.cancel();
        },
        pointerleave: (_event, { api, store }) => {
          if (store.get().holding) api.cancel();
        },
        pointercancel: (_event, { api, store }) => {
          if (store.get().holding) api.cancel();
        },
        keydown: (event, { api }) => {
          const keyEvent = event as KeyboardEvent;
          if ((keyEvent.key === " " || keyEvent.key === "Enter") && !keyEvent.repeat) {
            keyEvent.preventDefault();
            api.startHold();
          }
        },
        keyup: (event, { api, store }) => {
          const keyEvent = event as KeyboardEvent;
          if ((keyEvent.key === " " || keyEvent.key === "Enter") && store.get().holding) {
            keyEvent.preventDefault();
            api.cancel();
          }
        },
        blur: (_event, { api, store }) => {
          if (store.get().holding) api.cancel();
        },
      },
    }),
  }),
  agent: {
    actions: ["confirm", "cancel"],
  },
});

const { Root: HoldRoot } = createParts(holdToConfirmPrimitive, { root: "button" });

export type HoldToConfirmVariant = "destructive" | "primary" | "outline";

export type HoldToConfirmProps = Omit<ComponentProps<"button">, "onChange"> & {
  /** Hold duration in milliseconds required before confirmation fires. Default: 1000 */
  durationMs?: number;
  /** Duration in milliseconds before confirmed feedback resets; 0 keeps it. Default: 1800 */
  resetMs?: number;
  /** Visual emphasis of the button. Default: "destructive" */
  variant?: HoldToConfirmVariant;
  /** Play synthesized tick and confirm audio cues. Default: false */
  sound?: boolean;
  /** Callback invoked when the hold completes or an agent confirms. */
  onConfirm?: () => void | Promise<void>;
  /** Callback invoked when an active hold is released before completion; not when `disabled` ends the hold. */
  onCancel?: () => void;
  /** Localized accessible and status label overrides. */
  labels?: Partial<typeof holdToConfirmMessages>;
  /** Visible idle label inside the hold button. */
  children?: ReactNode;
};

const VARIANT_CLASSES: Record<HoldToConfirmVariant, string> = {
  destructive: `border-destructive/40 bg-destructive/10 text-destructive ${LIT_SHADOW}`,
  primary: `border-primary/25 bg-primary/10 text-foreground ${LIT}`,
  outline: `text-foreground ${CHIP}`,
};

const FILL_CLASSES: Record<HoldToConfirmVariant, string> = {
  destructive: "bg-destructive/20",
  primary: "bg-primary/15",
  outline: "bg-fader-accent/15",
};

/**
 * Press-and-hold confirmation micro-interaction with smooth scaleX progress fill,
 * cancel-on-release, keyboard hold support, optional sound, and UI SDK agent actions.
 */
export function HoldToConfirm({
  durationMs = 1000,
  resetMs = 1800,
  variant = "destructive",
  sound = false,
  disabled = false,
  onConfirm,
  onCancel,
  labels,
  children,
  className,
  ...props
}: HoldToConfirmProps) {
  const t = useMessages("hold-to-confirm", holdToConfirmMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playTick = useSound(tickSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });

  return (
    <HoldRoot
      {...props}
      durationMs={durationMs}
      resetMs={resetMs}
      disabled={disabled}
      onHoldStart={() => {
        if (sound) playTick({ pitch: 0.92 });
      }}
      onConfirm={async () => {
        await onConfirm?.();
        if (sound) playConfirm();
      }}
      onCancel={onCancel}
      className={cn(
        "relative inline-flex h-9 shrink-0 cursor-pointer select-none items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium",
        // On touch screens the hit area stays the 40 px it was before the
        // button moved to the 36 px scale.
        "any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-x-0 any-pointer-coarse:before:-inset-y-0.75",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "data-[holding]:scale-(--press-scale) motion-reduce:data-[holding]:scale-100",
        "data-[confirmed]:border-success/50 data-[confirmed]:bg-success/10 data-[confirmed]:text-success",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        VARIANT_CLASSES[variant],
        hoverCapable &&
          (variant === "destructive"
            ? "hover:border-destructive/65 hover:bg-destructive/15"
            : variant === "primary"
              ? "hover:border-primary/40 hover:bg-primary/15"
              : "hover:border-border-strong hover:bg-surface-2"),
        className,
      )}
    >
      {(state) => (
        <>
          {/* The fill is clipped here, not by the button, so the button's
              touch hit area can reach past its edge. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
            <motion.span
              initial={false}
              animate={{ scaleX: state.confirmed || state.holding ? 1 : 0 }}
              transition={
                state.holding
                  ? { duration: durationMs / 1000, ease: "linear" }
                  : reduced
                    ? { duration: 0.08, ease: EASE_OUT }
                    : { duration: 0.2, ease: EASE_OUT }
              }
              className={cn(
                "absolute inset-0 origin-left",
                state.confirmed ? "bg-success/15" : FILL_CLASSES[variant],
              )}
            />
          </span>
          <span className="relative z-10 inline-flex items-center gap-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {state.pending ? (
                <motion.span
                  key="pending"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                  transition={swap}
                  className="inline-flex items-center gap-2"
                >
                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  <span>{t("pending")}</span>
                </motion.span>
              ) : state.confirmed ? (
                <motion.span
                  key="confirmed"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, filter: "blur(3px)" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, filter: "blur(3px)" }}
                  transition={swap}
                  className="inline-flex items-center gap-2"
                >
                  <Check className="size-4" aria-hidden="true" />
                  <span>{t("confirmed")}</span>
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                  transition={swap}
                  className="inline-flex items-center gap-2"
                >
                  {children ?? t("action")}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <span className="sr-only" aria-live="polite">
            {state.confirmed ? t("confirmed") : state.holding ? t("holding") : ""}
          </span>
        </>
      )}
    </HoldRoot>
  );
}
