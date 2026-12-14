"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { type ComponentProps, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { SPRING_MORPH } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { errorSound } from "@/lib/sounds/error";
import { cn } from "@/lib/utils";

/** Default English labels for MorphButton. */
export const morphButtonMessages = {
  action: "Save changes",
  loading: "Saving",
  success: "Saved",
  error: "Failed, try again",
};

/** Where the button is in its run: waiting, working, or showing the outcome. */
export type MorphButtonStatus = "idle" | "loading" | "success" | "error";

type MorphPrimitiveOptions = {
  resetMs?: number;
  errorResetMs?: number;
  disabled?: boolean;
  onAction?: () => void | Promise<void>;
  onStatusChange?: (status: MorphButtonStatus) => void;
  onSettled?: (status: "success" | "error", byPerson: boolean) => void;
};

const morphButtonPrimitive = definePrimitive({
  name: "morph-button",
  options: {
    resetMs: "number",
    errorResetMs: "number",
    disabled: "boolean",
    onAction: "action",
    onStatusChange: "callback",
    onSettled: "callback",
  },
  controlled: ["status", "disabled"],
  state: (options: MorphPrimitiveOptions) => ({
    status: "idle" as MorphButtonStatus,
    pending: false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: MorphPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    let rejectPending: ((reason: Error) => void) | undefined;
    let destroyed = false;

    const clearReset = () => {
      if (resetTimer !== undefined) {
        clearTimeout(resetTimer);
        resetTimer = undefined;
      }
    };

    context.onDestroy(() => {
      destroyed = true;
      clearReset();
      rejectPending?.(new Error("Morph button was unmounted."));
      rejectPending = undefined;
    });

    const setStatus = (status: MorphButtonStatus) => {
      context.store.set({ status, pending: status === "loading" });
      context.options().onStatusChange?.(status);
    };

    const scheduleReset = (ms: number) => {
      clearReset();
      if (ms > 0) {
        resetTimer = setTimeout(() => {
          if (!destroyed) setStatus("idle");
        }, ms);
      }
    };

    // The one gate for a run, from a press or an agent: the same refusals
    // for both, thrown so an agent hears why and a press simply does nothing.
    const assertCanRun = () => {
      if (context.options().disabled) throw new Error("Morph button is disabled.");
      if (context.store.get().status === "loading") {
        throw new Error("Morph button is already running its action.");
      }
    };

    const execute = async (byPerson: boolean) => {
      const { onAction, resetMs = 1600, errorResetMs = 2400, onSettled } = context.options();
      clearReset();
      setStatus("loading");
      try {
        const result = onAction?.();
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
      } catch (err) {
        if (destroyed) throw err;
        setStatus("error");
        onSettled?.("error", byPerson);
        scheduleReset(errorResetMs);
        throw err instanceof Error ? err : new Error("Morph button action failed.");
      }
      if (destroyed) return;
      setStatus("success");
      onSettled?.("success", byPerson);
      scheduleReset(resetMs);
    };

    return {
      /** Runs the action: loading, then success or error, then back to idle. */
      run: () => {
        assertCanRun();
        return execute(false);
      },
      /** Returns from a shown outcome to idle at once. */
      reset: () => {
        if (context.options().disabled) throw new Error("Morph button is disabled.");
        if (context.store.get().status === "loading") {
          throw new Error("Morph button is running its action and cannot reset now.");
        }
        clearReset();
        if (context.store.get().status !== "idle") setStatus("idle");
      },
      press: () => {
        try {
          assertCanRun();
        } catch {
          return;
        }
        void execute(true).catch(() => {});
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ status: state.status, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        // Never native `disabled`: the button keeps focus through every state.
        "aria-disabled": state.disabled || state.status === "loading" ? "true" : undefined,
        "aria-busy": state.status === "loading" ? "true" : undefined,
        "data-status": state.status,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }) => api.press(),
    }),
  }),
  agent: {
    actions: ["run", "reset"],
  },
});

const { Root: MorphRoot } = createParts(morphButtonPrimitive, { root: "button" });

/** One state's icon and label, centred in the pill whatever the pill's width is. */
const FACE_CLASS =
  "absolute top-1/2 left-1/2 inline-flex w-max -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap";

type MorphPillProps = {
  compact: boolean;
  transition: Transition;
  className?: string;
  /** The current face, drawn unseen: it alone decides the width. */
  sizer: ReactNode;
  children: ReactNode;
};

/**
 * The visible pill. It animates its real width to fit the content, so the
 * button's own box, its focus ring, and anything beside it follow the morph
 * instead of jumping to the new size while the pill is still catching up.
 */
function MorphPill({ compact, transition, className, sizer, children }: MorphPillProps) {
  const contentRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number>();

  useLayoutEffect(() => {
    const content = contentRef.current;
    const pill = content?.parentElement;
    if (!content || !pill) return;
    const measure = () => {
      const next = content.offsetWidth + (pill.offsetWidth - pill.clientWidth);
      // No layout to measure (a test DOM, a hidden tab): keep the natural width.
      if (content.offsetWidth > 0) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={width === undefined ? undefined : { width }}
      transition={transition}
      style={{ borderRadius: 999 }}
      className={className}
    >
      <span
        ref={contentRef}
        className={cn(
          "invisible inline-flex h-full shrink-0 items-center justify-center gap-2 whitespace-nowrap",
          compact ? "w-[calc(2.25rem-2px)]" : "w-max px-4",
        )}
      >
        {compact ? null : sizer}
      </span>
      {/* The faces that are seen. Each one sits in the middle of the pill, so a
          label on its way out is clipped evenly on both sides while the pill
          shrinks, and is never pushed against one edge or over the spinner. */}
      <span className="absolute inset-0">{children}</span>
    </motion.span>
  );
}

export type MorphButtonProps = Omit<ComponentProps<"button">, "onChange" | "disabled"> & {
  /** Work to run on press; return a Promise to hold the loading state until it settles. A rejection shows the error state. */
  onAction?: () => void | Promise<void>;
  /** Callback fired whenever the status changes. */
  onStatusChange?: (status: MorphButtonStatus) => void;
  /** Milliseconds the success state shows before returning to idle; 0 keeps it. Default: 1600 */
  resetMs?: number;
  /** Milliseconds the error state shows before returning to idle; 0 keeps it. Default: 2400 */
  errorResetMs?: number;
  /** Refuses presses and agent runs while keeping the button focusable. Default: false */
  disabled?: boolean;
  /** Play the confirm sound on success and the error sound on failure after a press. Default: false */
  sound?: boolean;
  /** Localized visible, accessible, and announced label overrides. */
  labels?: Partial<typeof morphButtonMessages>;
  /** Visible idle content; defaults to the `action` label. */
  children?: ReactNode;
};

/**
 * Status button that morphs its width and icon on a spring from idle to
 * loading to success or error, announces each state, and returns to idle.
 */
export function MorphButton({
  onAction,
  onStatusChange,
  resetMs = 1600,
  errorResetMs = 2400,
  disabled = false,
  sound = false,
  labels,
  children,
  className,
  ...props
}: MorphButtonProps) {
  const t = useMessages("morph-button", morphButtonMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playError = useSound(errorSound, { enabled: sound });
  const [announced, setAnnounced] = useState<MorphButtonStatus>("idle");
  const nameId = useId();
  const morph = reduced ? swap : SPRING_MORPH;
  const iconMotion = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.6, filter: "blur(3px)" },
        animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, scale: 0.6, filter: "blur(3px)" },
      };

  const face = (status: MorphButtonStatus): ReactNode =>
    status === "loading" ? (
      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
    ) : status === "success" ? (
      <>
        <Check className="size-4" aria-hidden="true" />
        <span>{t("success")}</span>
      </>
    ) : status === "error" ? (
      <>
        <RotateCcw className="size-4" aria-hidden="true" />
        <span>{t("error")}</span>
      </>
    ) : (
      (children ?? t("action"))
    );

  return (
    <>
      <MorphRoot
        {...props}
        resetMs={resetMs}
        errorResetMs={errorResetMs}
        disabled={disabled}
        onAction={onAction}
        aria-labelledby={props["aria-label"] ? undefined : nameId}
        onStatusChange={(status) => {
          setAnnounced(status);
          onStatusChange?.(status);
        }}
        onSettled={(status, byPerson) => {
          if (!sound || !byPerson) return;
          if (status === "success") playConfirm();
          else playError();
        }}
        className={cn(
          // Exception to the control shape rule: the button stays a pill,
          // because its morph is pill to circle and back. Height follows the
          // 36 px scale; on touch screens the hit area keeps the 40 px it had.
          "group/morph relative inline-flex h-9 shrink-0 cursor-pointer select-none items-center justify-center rounded-full text-sm font-medium",
          "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-0.5",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "aria-disabled:cursor-default data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
          className,
        )}
      >
        {(state) => (
          <>
            {/* One name for the current state; the animated layers below are
                visual only, so an exiting label never leaks into the name. */}
            <span id={nameId} className="sr-only">
              {state.status === "idle" ? (children ?? t("action")) : t(state.status)}
            </span>
            <MorphPill
              compact={state.status === "loading"}
              transition={morph}
              sizer={face(state.status)}
              className={cn(
                "relative inline-flex h-9 items-center justify-center overflow-hidden border shadow-xs",
                // The text colour changes at once: fading it with the background
                // passes through a moment where both are the same grey.
                "transition-[background-color,border-color] duration-200",
                state.status === "error"
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : state.status === "success"
                    ? "border-border-strong bg-surface-2 text-foreground"
                    : "border-transparent bg-primary text-primary-foreground",
                hoverCapable && state.status === "idle" && !state.disabled && "group-hover/morph:bg-primary/90",
              )}
            >
              <AnimatePresence initial={false}>
                <motion.span key={state.status} {...iconMotion} transition={swap} className={FACE_CLASS}>
                  {face(state.status)}
                </motion.span>
              </AnimatePresence>
            </MorphPill>
          </>
        )}
      </MorphRoot>
      {/* Outside the button so the announcement never doubles its name. */}
      <span className="sr-only" aria-live="polite" data-morph-status="">
        {announced === "idle" ? "" : t(announced)}
      </span>
    </>
  );
}
