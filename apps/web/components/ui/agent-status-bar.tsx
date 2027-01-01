"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Hand, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EASE_IN_OUT, EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { KEY } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { useMotionPresets } from "@/lib/motion";
import { PresenceGate } from "@/lib/presence-gate";
import { cn } from "@/lib/utils";

/** Default English labels for AgentStatusBar. */
export const agentStatusBarMessages = {
  regionLabel: "Agent status",
  idle: "Ready",
  working: "Working",
  waiting: "Waiting for you",
  stopped: "Stopped",
  done: "Done",
  stop: "Stop",
};

/** Where the agent's turn is: not started, running, held for the person's answer, stopped by them, or finished. */
export type AgentStatus = "idle" | "working" | "waiting" | "stopped" | "done";
export type AgentStatusBarSize = "md" | "lg";

/** A turn in progress, which is what Stop can end. */
const isRunning = (status: AgentStatus) => status === "working" || status === "waiting";

type AgentStatusBarPrimitiveOptions = {
  status: AgentStatus;
  activity: string | null;
  onStop?: () => void;
};

const agentStatusBarPrimitive = definePrimitive({
  name: "agent-status-bar",
  options: { status: "string", activity: "value", onStop: "callback" },
  controlled: ["status", "activity"],
  state: (options: AgentStatusBarPrimitiveOptions) => ({
    status: options.status,
    activity: options.activity,
  }),
  sync: (options: AgentStatusBarPrimitiveOptions) => ({
    status: options.status,
    activity: options.activity,
  }),
  api: (context) => ({
    /** Ends the running turn, for the Stop button and for an agent alike. */
    stop: () => {
      const { status, onStop } = context.options();
      if (!onStop) throw new Error("This agent can't be stopped from here.");
      if (!isRunning(status)) throw new Error(`Nothing to stop: the agent is ${status}.`);
      onStop();
    },
  }),
  slots: (slot) => ({
    root: slot({
      role: "group",
      // Not a tab stop: it takes focus only when Stop leaves while holding it.
      attrs: (state) => ({ tabindex: "-1", "data-status": state.status }),
    }),
    stop: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.stop(),
    }),
  }),
  agent: { actions: ["stop"] },
});

const { Root: AgentStatusBarRoot, Stop: AgentStatusBarStop } = createParts(agentStatusBarPrimitive, {
  root: "div",
  stop: "button",
});

const SIZE_CLASSES: Record<AgentStatusBarSize, { root: string; action: string }> = {
  md: { root: "h-9 gap-2.5 ps-3.5 pe-[3px]", action: "h-7 px-3" },
  lg: { root: "h-11 gap-3 ps-4.5 pe-[3px]", action: "h-9 px-4" },
};

/** Where each fader's knob rests, and the path it rides while the agent works, px from the middle. */
const FADERS = [
  { rest: 2.5, path: [2.5, -4, 1, -2, 2.5], duration: 1.9 },
  { rest: -2.5, path: [-2.5, 3.5, -1, 4, -2.5], duration: 2.3 },
  { rest: 1, path: [1, -3, 4, -1, 1], duration: 2.1 },
];

/** Three small faders: at rest while idle, riding while the agent works. */
function FaderGlyph({ moving }: { moving: boolean }) {
  return (
    <span className="flex size-4 items-center justify-between px-px">
      {FADERS.map((fader) => (
        <span key={fader.rest} className="relative flex h-3.5 w-0.5 items-center justify-center rounded-full bg-current/25">
          <motion.span
            animate={{ y: moving ? fader.path : fader.rest }}
            transition={
              moving
                ? { duration: fader.duration, repeat: Number.POSITIVE_INFINITY, ease: EASE_IN_OUT }
                : { duration: 0.2, ease: EASE_OUT }
            }
            initial={{ y: fader.rest }}
            className="absolute size-1 rounded-full bg-current"
          />
        </span>
      ))}
    </span>
  );
}

function StatusGlyph({ status, reduced }: { status: AgentStatus; reduced: boolean }) {
  if (status === "waiting") return <Hand className="size-4 text-warning" />;
  if (status === "stopped") return <Square className="size-3 fill-current text-muted-foreground" />;
  if (status === "done") return <Check className="size-4 text-success" strokeWidth={2.5} />;
  return <FaderGlyph moving={status === "working" && !reduced} />;
}

/** Seconds since the turn started. Waiting for the person counts; the total stays when the turn ends. */
function useElapsedSeconds(running: boolean, enabled: boolean) {
  const [seconds, setSeconds] = useState(0);
  // Kept while the time is hidden too, so it is right when it is shown halfway.
  const turn = useRef<{ startedAt: number; endedAt?: number } | null>(null);
  useEffect(() => {
    if (!running) return;
    const current: { startedAt: number; endedAt?: number } = { startedAt: performance.now() };
    turn.current = current;
    return () => {
      current.endedAt = performance.now();
    };
  }, [running]);
  useEffect(() => {
    if (!enabled) return;
    const read = () => {
      if (!turn.current) return;
      const { startedAt, endedAt = performance.now() } = turn.current;
      setSeconds(Math.floor((endedAt - startedAt) / 1000));
    };
    read();
    if (!running) return;
    const timer = setInterval(read, 250);
    return () => clearInterval(timer);
  }, [enabled, running]);
  return seconds;
}

function formatElapsed(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export type AgentStatusBarProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** Where the agent's turn is. */
  status: AgentStatus;
  /** What the agent is doing now, what it waits for, or how the turn ended, such as "Setting Region to Europe". One line: keep a question a person must answer short enough to show whole. */
  activity?: string;
  /** Ends the turn, usually by aborting the `AbortController` whose signal went to `agent.act()`. Stop shows only with this, and only while the agent works or waits. */
  onStop?: () => void;
  /** Show how long the turn has run. Default: false */
  showElapsed?: boolean;
  /** Read each activity out to screen readers. Turn it off beside Agent Cursor, which already does. Default: true */
  announceActivity?: boolean;
  /** Extra controls before Stop, such as a button that answers a waiting agent. */
  children?: ReactNode;
  /** Bar height. Default: "md" */
  size?: AgentStatusBarSize;
  /** Localized text overrides for each status and the Stop button. */
  labels?: Partial<typeof agentStatusBarMessages>;
};

/**
 * Pill-shaped bar that tells a person what an agent is doing now and lets them
 * stop it: ready, working, waiting for them, stopped, or done, with an optional
 * running time and a `stop` action for a supervising agent.
 */
export function AgentStatusBar({
  status,
  activity,
  onStop,
  showElapsed = false,
  announceActivity = true,
  children,
  size = "md",
  labels,
  className,
  ref,
  "aria-label": ariaLabel,
  ...props
}: AgentStatusBarProps) {
  const t = useMessages("agent-status-bar", agentStatusBarMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const rootRef = useRef<HTMLDivElement>(null);
  const running = isRunning(status);
  const canStop = running && onStop !== undefined;
  const seconds = useElapsedSeconds(running, showElapsed);

  // Stop and the controls beside it leave as the turn moves on. If one held
  // focus, the bar takes it, so a keyboard user is not dropped back to the top
  // of the page. A leaving control is already inert here (see PresenceGate).
  const hasActions = Boolean(children);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a control comes or goes
  useLayoutEffect(() => {
    const root = rootRef.current;
    const focused = document.activeElement;
    if (root?.contains(focused) && focused?.closest("[inert]")) root.focus({ preventScroll: true });
  }, [canStop, hasActions]);

  const label = t(status);
  // While the agent runs, the activity is the news and the glyph says the rest.
  const title = running ? activity || label : label;
  const note = running ? undefined : activity;
  const spoken = activity && announceActivity ? `${label}. ${activity}` : label;

  const enter = reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, filter: "blur(2px)" };
  const rest = reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" };
  const exit = { ...enter, transition: { duration: 0.12, ease: EASE_OUT } };

  return (
    <AgentStatusBarRoot
      {...props}
      ref={mergeRefs(ref, rootRef)}
      status={status}
      activity={activity ?? null}
      onStop={onStop}
      aria-label={ariaLabel ?? t("regionLabel")}
      className={cn(
        "relative flex w-full max-w-md items-center rounded-full border border-border bg-card text-sm text-foreground shadow-xs",
        "transition-[background-color,border-color] duration-200 ease-[var(--ease-fader-out)]",
        "data-[status=waiting]:border-warning/45 data-[status=waiting]:bg-[color-mix(in_oklab,var(--warning)_9%,var(--card))]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        SIZE_CLASSES[size].root,
        className,
      )}
    >
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {spoken}
      </span>
      {activity && !announceActivity ? <span className="sr-only">{activity}</span> : null}

      <span aria-hidden="true" className="relative inline-flex size-4 shrink-0 items-center justify-center">
        <AnimatePresence initial={false}>
          <motion.span
            // Idle and working share the faders, which simply start to move.
            key={status === "idle" ? "working" : status}
            initial={enter}
            animate={rest}
            exit={exit}
            transition={swap}
            className={cn(
              "absolute inset-0 inline-flex items-center justify-center transition-colors duration-200",
              status === "idle" && "text-muted-foreground",
            )}
          >
            <StatusGlyph status={status} reduced={reduced} />
          </motion.span>
        </AnimatePresence>
      </span>

      <span aria-hidden="true" className="relative h-5 min-w-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.span
            key={`${title}|${note ?? ""}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(3px)" }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{
              ...(reduced ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(3px)" }),
              transition: { duration: 0.14, ease: EASE_OUT },
            }}
            transition={swap}
            className="absolute inset-0 truncate leading-5 font-medium"
          >
            {title}
            {note ? <span className="ms-2 font-normal text-muted-foreground">{note}</span> : null}
          </motion.span>
        </AnimatePresence>
      </span>

      <AnimatePresence mode="popLayout" initial={false}>
        {showElapsed && status !== "idle" ? (
          // Keyed by its neighbours: when Stop comes or goes the time fades over
          // to its new place, where one element would jump.
          <motion.span
            key={`time-${canStop}-${hasActions}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_OUT } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className={cn("shrink-0 text-xs text-muted-foreground tabular-nums", !canStop && !hasActions && "pe-3")}
          >
            <time dateTime={`PT${seconds}S`}>{formatElapsed(seconds)}</time>
          </motion.span>
        ) : null}
        {hasActions ? (
          <motion.span key="actions" initial={enter} animate={rest} exit={exit} transition={swap} className="shrink-0">
            <PresenceGate>
              {({ gate }) => (
                <span {...gate} className="flex items-center gap-1">
                  {children}
                </span>
              )}
            </PresenceGate>
          </motion.span>
        ) : null}
        {canStop ? (
          <motion.span
            key="stop"
            initial={enter}
            animate={rest}
            exit={exit}
            transition={swap}
            // Controls that sit together sit closer than the parts of the bar.
            className={cn("shrink-0", hasActions && "-ms-1.5")}
          >
            <PresenceGate>
              {({ gate }) => (
                <span {...gate} className="flex">
                  <AgentStatusBarStop
                    className={cn(
                      "inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full bg-fader-accent text-xs font-medium text-fader-accent-foreground",
                      KEY,
                      "transition-[background-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                      "hover:bg-fader-accent/85 active:scale-(--press-scale) motion-reduce:active:scale-100",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      SIZE_CLASSES[size].action,
                    )}
                  >
                    <Square aria-hidden="true" className="size-2.5 fill-current" />
                    {t("stop")}
                  </AgentStatusBarStop>
                </span>
              )}
            </PresenceGate>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </AgentStatusBarRoot>
  );
}
