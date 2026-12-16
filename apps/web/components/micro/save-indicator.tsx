"use client";

import { AlertCircle, Check, Cloud, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps } from "react";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for SaveIndicator. */
export const saveIndicatorMessages = {
  idle: "All changes synced",
  saving: "Saving changes",
  saved: "Saved",
  error: "Save failed",
};

export type SaveIndicatorStatus = "idle" | "saving" | "saved" | "error";
export type SaveIndicatorSize = "sm" | "md";

const CONTAINER_STATE_CLASSES: Record<SaveIndicatorStatus, string> = {
  idle: "border-border bg-card text-muted-foreground",
  saving: "border-border bg-card text-foreground",
  saved: "border-success/35 bg-success/10 text-success",
  error: "border-destructive/40 bg-destructive/10 text-destructive",
};

export type SaveIndicatorProps = Omit<ComponentProps<"output">, "children"> & {
  /** Current auto-save persistence state displayed by the pill. */
  status: SaveIndicatorStatus;
  /** Pill height and side padding; the text size stays the same. Default: "md" */
  size?: SaveIndicatorSize;
  /** Localized text overrides for each auto-save state. */
  labels?: Partial<typeof saveIndicatorMessages>;
};

/**
 * Stateful auto-save status pill transitioning cleanly across idle, saving, saved,
 * and error states with reduced-motion-safe icon and label swaps.
 */
export function SaveIndicator({
  status,
  size = "md",
  labels,
  className,
  ...props
}: SaveIndicatorProps) {
  const t = useMessages("save-indicator", saveIndicatorMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const text = t(status);

  const icon =
    status === "saving" ? (
      <Loader2 className="size-3.5 animate-spin text-sky motion-reduce:animate-none" />
    ) : status === "saved" ? (
      <Check className="size-3.5 text-success" />
    ) : status === "error" ? (
      <AlertCircle className="size-3.5 text-destructive" />
    ) : (
      <Cloud className="size-3.5 text-muted-foreground" />
    );

  return (
    <output
      {...props}
      aria-live="polite"
      data-status={status}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border font-medium shadow-xs transition-[background-color,border-color,color] duration-200",
        size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-xs",
        CONTAINER_STATE_CLASSES[status],
        className,
      )}
    >
      <span className="relative inline-flex size-3.5 shrink-0 items-center justify-center" aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, filter: "blur(2px)" }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, filter: "blur(2px)" }}
            transition={swap}
            className="inline-flex"
          >
            {icon}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="relative inline-flex overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={swap}
            className="whitespace-nowrap"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
    </output>
  );
}
