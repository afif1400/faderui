"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for ThinkingIndicator. */
export const thinkingIndicatorMessages = {
  label: "Thinking",
  seconds: "{seconds}s",
  minutes: "{minutes}m {seconds}s",
};

type ThinkingPrimitiveOptions = {
  elapsed: number | null;
};

const thinkingIndicatorPrimitive = definePrimitive({
  name: "thinking-indicator",
  options: { elapsed: "number" },
  // The label is the indicator's name; this is how long the work has run, in
  // whole seconds, or null when the app gave no start time.
  controlled: ["elapsed"],
  state: (options: ThinkingPrimitiveOptions) => ({ elapsed: options.elapsed ?? null }),
  sync: (options: ThinkingPrimitiveOptions) => ({ elapsed: options.elapsed ?? null }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({ role: "status" }),
  }),
  // A reply on its way has nothing to operate.
  agent: { actions: [] },
});

const { Root: ThinkingRoot } = createParts(thinkingIndicatorPrimitive, { root: "div" });

/** One orbit of the satellite, in seconds. Slow enough to read as calm, not busy. */
const ORBIT_S = 2.4;
/** Sine-shaped easing, so two half orbits at a quarter turn apart trace an ellipse. */
const SINE = "cubic-bezier(0.37, 0, 0.63, 1)";

// A small core breathes while a satellite circles it on a tilted orbit. Across
// and up are two separate back-and-forth motions a quarter turn apart, which
// trace an ellipse; on the far side the satellite shrinks, dims and passes
// behind the core. The rules travel with the component, as an installed copy
// has no page-wide reset. Under reduced motion it holds one pose mid-orbit,
// which still reads as a body at work, and the label carries the meaning.
const KEYFRAMES =
  "@keyframes faderui-think-across{from{transform:translateX(-8px)}to{transform:translateX(8px)}}" +
  "@keyframes faderui-think-depth{from{transform:translateY(-3.5px) scale(.55);opacity:.4;z-index:0}to{transform:translateY(3.5px) scale(1);opacity:1;z-index:2}}" +
  "@keyframes faderui-think-breathe{0%,to{transform:scale(.8)}50%{transform:scale(1)}}" +
  "@media (prefers-reduced-motion: reduce){.faderui-think-part{animation:none !important}}";

const ACROSS: CSSProperties = {
  transform: "translateX(6px)",
  animation: `faderui-think-across ${ORBIT_S / 2}s ${SINE} ${-ORBIT_S / 4}s infinite alternate`,
};
const DEPTH: CSSProperties = {
  transform: "translateY(2.5px)",
  zIndex: 2,
  animation: `faderui-think-depth ${ORBIT_S / 2}s ${SINE} 0s infinite alternate`,
};
const BREATHE: CSSProperties = {
  animation: `faderui-think-breathe ${ORBIT_S}s ${SINE} infinite`,
};

function Orbit() {
  return (
    <span aria-hidden="true" className="relative isolate inline-flex h-4 w-6 shrink-0 -rotate-[18deg] text-foreground">
      <style href="faderui-thinking-indicator" precedence="medium">
        {KEYFRAMES}
      </style>
      {/* The orbit itself, a hairline, so the tilt reads before the satellite moves. */}
      <svg aria-hidden="true" viewBox="0 0 24 16" className="absolute inset-0 size-full overflow-visible">
        <ellipse cx="12" cy="8" rx="8" ry="3.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.2" />
      </svg>
      <span className="faderui-think-part absolute top-1/2 left-1/2 z-[1] -mt-[3.5px] -ml-[3.5px] size-[7px] rounded-full bg-current" style={BREATHE} />
      <span className="faderui-think-part absolute top-1/2 left-1/2 -mt-[2px] -ml-[2px]" style={DEPTH}>
        <span className="faderui-think-part block size-1 rounded-full bg-current" style={ACROSS} />
      </span>
    </span>
  );
}

const toTime = (value: Date | number) => (value instanceof Date ? value.getTime() : value);

export type ThinkingIndicatorProps = Omit<ComponentProps<"div">, "children"> & {
  /** What the assistant is doing, such as "Reading 3 files"; a new label swaps in and is announced once. Default: "Thinking" */
  label?: string;
  /** When the work began. Without it no elapsed time is shown. */
  startedAt?: Date | number;
  /** Milliseconds of work before the elapsed time appears; short waits do not need a clock. Default: 3000 */
  showElapsedAfter?: number;
  /** Whether the first words of the reply have arrived; the indicator then hands its line over to `children`. Default: false */
  done?: boolean;
  /** The reply, shown in the indicator's place once `done` is true. */
  children?: ReactNode;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof thinkingIndicatorMessages>;
};

/**
 * Stands in for a reply that has not started: a core and a satellite on a
 * tilted orbit, a label that can change with a soft swap, and the elapsed time
 * after a delay. When the first words arrive it gives its line to the reply,
 * so the message does not jump. Screen readers hear each label once, never the
 * clock. An agent reads the label and the elapsed seconds.
 */
export function ThinkingIndicator({
  label,
  startedAt,
  showElapsedAfter = 3000,
  done = false,
  children,
  labels,
  className,
  ...props
}: ThinkingIndicatorProps) {
  const t = useMessages("thinking-indicator", thinkingIndicatorMessages, labels);
  const { reduced, swap, layout } = useMotionPresets();
  const nameId = useId();
  const text = label?.trim() ? label : t("label");
  // A reply that was already there, as in a chat history, does not fade in.
  const wasDone = useRef(done).current;

  // Read after mount: the server and the first client render must agree.
  const [now, setNow] = useState<number | null>(null);
  const start = startedAt === undefined ? undefined : toTime(startedAt);
  useEffect(() => {
    if (start === undefined || done || Number.isNaN(start)) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      // Wake on the next whole second of the work, not of the wall clock.
      timer = setTimeout(tick, 1000 - (((current - start) % 1000) + 1000) % 1000);
    };
    tick();
    return () => clearTimeout(timer);
  }, [start, done]);

  const ms = start === undefined || now === null || Number.isNaN(start) ? null : Math.max(0, now - start);
  const elapsed = ms === null ? null : Math.floor(ms / 1000);
  const showClock = elapsed !== null && ms !== null && ms >= Math.max(0, showElapsedAfter);
  const clock =
    elapsed === null
      ? ""
      : elapsed < 60
        ? t("seconds", { seconds: String(elapsed) })
        : t("minutes", { minutes: String(Math.floor(elapsed / 60)), seconds: String(elapsed % 60).padStart(2, "0") });

  const swapIn = reduced ? { opacity: 0 } : { opacity: 0, y: "0.55em", filter: "blur(3px)" };
  const swapOut = reduced
    ? { opacity: 0, transition: { duration: 0.12 } }
    : { opacity: 0, y: "-0.55em", filter: "blur(3px)", transition: { duration: 0.16, ease: EASE_OUT } };

  return (
    <div {...props} data-slot="thinking-indicator-line" className={cn("relative min-w-0", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {done ? null : (
          <motion.div
            key="indicator"
            initial={false}
            animate={{ opacity: 1 }}
            // Leaving, it lies over the reply's first line, so nothing below moves.
            exit={{ opacity: 0, transition: { duration: reduced ? 0.12 : 0.18, ease: EASE_OUT } }}
            className="w-full"
          >
            <ThinkingRoot
              elapsed={elapsed}
              aria-labelledby={nameId}
              // One line of the reply's own text, so the hand-over keeps the height.
              className="flex h-[1lh] min-w-0 items-center gap-2 text-muted-foreground"
            >
              <Orbit />
              {/* The only thing the status region says: the label, once per change. */}
              <span id={nameId} className="sr-only">
                {text}
              </span>
              <span aria-hidden="true" className="relative inline-flex min-w-0 items-center overflow-hidden text-[13px]">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={text}
                    initial={swapIn}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={swapOut}
                    transition={reduced ? { duration: 0.14, ease: EASE_OUT } : { ...swap, opacity: { duration: 0.2, ease: EASE_OUT } }}
                    className="block truncate font-medium text-foreground/85"
                  >
                    {text}
                  </motion.span>
                </AnimatePresence>
              </span>
              <AnimatePresence initial={false}>
                {showClock ? (
                  <motion.span
                    key="clock"
                    aria-hidden="true"
                    layout={reduced ? false : "position"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ layout, opacity: { duration: 0.3, ease: EASE_OUT } }}
                    className="inline-flex shrink-0 items-center gap-2.5 text-[13px] tabular-nums"
                  >
                    <span className="size-[3px] rounded-full bg-current opacity-60" />
                    {clock}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </ThinkingRoot>
          </motion.div>
        )}
      </AnimatePresence>
      {done ? (
        <motion.div
          initial={wasDone ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0.12 : 0.24, ease: EASE_OUT }}
          className="min-w-0"
        >
          {children}
        </motion.div>
      ) : null}
    </div>
  );
}
