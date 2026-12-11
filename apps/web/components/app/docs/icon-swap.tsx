"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Compact icon swapper honoring Fader UI's Motion language and Speed fader. */
export function IconSwap({
  value,
  className,
  children,
}: {
  value: string;
  className?: string;
  children: ReactNode;
}) {
  const { reduced, swap } = useMotionPresets();
  return (
    <span className={cn("relative inline-flex items-center justify-center", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={value}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, filter: "blur(2px)" }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, filter: "blur(2px)" }}
          transition={swap}
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Inline text swapper for cycling CLI slugs in install commands. */
export function TextSwap({
  value,
  className,
  children,
}: {
  value: string;
  className?: string;
  children: ReactNode;
}) {
  const { reduced, swap } = useMotionPresets();
  return (
    <span className={cn("relative inline-flex align-baseline", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={value}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={swap}
          className="inline-block"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
