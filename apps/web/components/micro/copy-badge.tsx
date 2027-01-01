"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps } from "react";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP, LIT } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { cn } from "@/lib/utils";

/** Default English labels for CopyBadge. */
export const copyBadgeMessages = {
  copy: "Copy {value}",
  copied: "Copied to clipboard",
};

type CopyBadgePrimitiveOptions = {
  value?: string;
  resetMs?: number;
  disabled?: boolean;
  onCopy?: (value: string) => void;
};

const copyBadgePrimitive = definePrimitive({
  name: "copy-badge",
  options: {
    value: "string",
    resetMs: "number",
    disabled: "boolean",
    onCopy: "callback",
  },
  controlled: ["copied", "disabled"],
  state: (options: CopyBadgePrimitiveOptions) => ({
    copied: false,
    pending: false,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: CopyBadgePrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;
    context.onDestroy(() => {
      destroyed = true;
      if (timer !== undefined) clearTimeout(timer);
    });
    return {
      async copy() {
        const { value = "", resetMs = 1500, disabled, onCopy } = context.options();
        if (disabled) {
          throw new Error("Copy badge is disabled.");
        }
        context.store.set({ pending: true });
        try {
          if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
            try {
              await navigator.clipboard.writeText(value);
            } catch {
              // Fall through when clipboard permissions are unavailable in embedded previews.
            }
          }
          if (destroyed) return;
          context.store.set({ copied: true, pending: false });
          onCopy?.(value);
          if (timer !== undefined) clearTimeout(timer);
          if (resetMs > 0) {
            timer = setTimeout(() => {
              if (!destroyed) context.store.set({ copied: false });
            }, resetMs);
          }
        } catch (err) {
          if (!destroyed) context.store.set({ pending: false });
          throw err;
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({ copied: state.copied, pending: state.pending, disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "data-copied": state.copied ? "" : undefined,
        "data-pending": state.pending ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      press: ({ api }) => {
        void api.copy();
      },
    }),
  }),
  agent: {
    actions: ["copy"],
  },
});

const { Root: CopyBadgeRoot } = createParts(copyBadgePrimitive, { root: "button" });

export type CopyBadgeVariant = "subtle" | "outline";

export type CopyBadgeProps = Omit<ComponentProps<"button">, "value" | "onCopy" | "children"> & {
  /** Token, code, or identifier copied to the clipboard on activation. */
  value: string;
  /** Optional display label rendered inside the chip instead of `value`. */
  label?: string;
  /** Duration in milliseconds before the checkmark resets to the copy icon; 0 keeps it. Default: 1500 */
  resetMs?: number;
  /** Surface style of the inline chip. Default: "subtle" */
  variant?: CopyBadgeVariant;
  /** Play the synthesized confirm chime when copied. Default: false */
  sound?: boolean;
  /** Callback invoked with `value` after every activation, also when the browser refuses clipboard access. */
  onCopy?: (value: string) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof copyBadgeMessages>;
};

/**
 * Compact inline code or token chip that copies on click with a spring Copy-to-Check morph,
 * polite live-region announcement, and UI SDK agent operability.
 */
export function CopyBadge({
  value,
  label,
  resetMs = 1500,
  variant = "subtle",
  sound = false,
  disabled = false,
  onCopy,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: CopyBadgeProps) {
  const t = useMessages("copy-badge", copyBadgeMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const display = label ?? value;

  return (
    <CopyBadgeRoot
      {...props}
      value={value}
      resetMs={resetMs}
      disabled={disabled}
      onCopy={(copiedValue) => {
        if (sound) playConfirm();
        onCopy?.(copiedValue);
      }}
      aria-label={ariaLabel ?? t("copy", { value: display })}
      className={cn(
        // Exception to the control shape rule: a control with no size prop is
        // md, but this chip sits inline in text and tables, so it takes sm.
        "inline-flex h-8 max-w-full shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-full border px-3.5 font-mono text-xs text-foreground",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "data-[copied]:border-success/50 data-[copied]:bg-success/10",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45",
        variant === "subtle" && `border-border bg-surface-2 ${LIT}`,
        variant === "outline" && CHIP,
        hoverCapable &&
          (variant === "subtle"
            ? "hover:border-border-strong hover:bg-surface-3"
            : "hover:border-border-strong hover:bg-surface-2"),
        className,
      )}
    >
      {(state) => (
        <>
          <span className="truncate">{display}</span>
          <span className="relative inline-flex size-3.5 shrink-0 items-center justify-center" aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              {state.copied ? (
                <motion.span
                  key="copied"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(2px)" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(2px)" }}
                  transition={swap}
                  className="inline-flex text-success"
                >
                  <Check className="size-3.5" />
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(2px)" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(2px)" }}
                  transition={swap}
                  className="inline-flex text-muted-foreground"
                >
                  <Copy className="size-3.5" />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <span className="sr-only" aria-live="polite">
            {state.copied ? t("copied") : ""}
          </span>
        </>
      )}
    </CopyBadgeRoot>
  );
}
