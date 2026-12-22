"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Copy, FastForward, RotateCcw, X } from "lucide-react";
import { animate, motion } from "motion/react";
import { type ComponentProps, useEffect, useId, useMemo, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for Terminal. */
export const terminalMessages = {
  label: "Terminal session",
  copy: "Copy commands",
  copied: "Commands copied",
  copyFailed: "Copy failed",
  replay: "Replay session",
  skip: "Show the whole session",
  exitCode: "exit {code}",
  transcriptCommand: "Command: {command}",
  transcriptExit: "Exited with code {code}",
};

/** One command and what it printed. */
export type TerminalStep = {
  /** The command as typed after the prompt. */
  command: string;
  /** What it printed: one string per line, or one string with line breaks. */
  output?: string | readonly string[];
  /** Exit status shown after the output; 0 reads as success, anything else as failure. Leave it out to show none. */
  exitCode?: number;
};

/** Where the session is: waiting to start, typing, or shown in full. */
export type TerminalStatus = "idle" | "playing" | "done";

type TerminalPrimitiveOptions = {
  status?: TerminalStatus;
  steps?: { command: string; output: string; exitCode: number | null }[];
  onReplay?: () => string | undefined;
  onSkip?: () => string | undefined;
};

const terminalPrimitive = definePrimitive({
  name: "terminal",
  options: {
    status: "string",
    steps: "value",
    onReplay: "action",
    onSkip: "action",
  },
  // The agent reads every command and its output at once, like a screen reader,
  // whatever has been typed out on screen so far.
  controlled: ["status", "steps"],
  state: (options: TerminalPrimitiveOptions) => ({
    status: options.status ?? "idle",
    steps: options.steps ?? [],
  }),
  sync: (options: TerminalPrimitiveOptions) => ({
    status: options.status ?? "idle",
    steps: options.steps ?? [],
  }),
  api: (context) => ({
    /** Types the session out again from the start. */
    replay: () => {
      const { onReplay, steps = [] } = context.options();
      if (steps.length === 0) throw new Error("Terminal has no commands to play.");
      return onReplay?.();
    },
    /** Shows the whole session at once. */
    skip: () => {
      const { onSkip, steps = [] } = context.options();
      if (steps.length === 0) throw new Error("Terminal has no commands to show.");
      return onSkip?.();
    },
  }),
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state) => ({ "data-status": state.status }),
    }),
  }),
  agent: { actions: ["replay", "skip"] },
});

const { Root: TerminalRoot } = createParts(terminalPrimitive, { root: "div" });

/** A pause before each command is typed, ms. */
const THINK_MS = 420;
/** The pause between the last letter and Enter, ms. */
const ENTER_MS = 260;
/** Between two lines of output, ms. */
const LINE_MS = 55;
/** Between the last line and the exit status, ms. */
const EXIT_MS = 140;

type TerminalEvent = { at: number; step: number; kind: "char" | "line" | "exit" };

/** Splits output into lines; a trailing line break adds no empty line. */
function linesOf(output: TerminalStep["output"]) {
  if (output === undefined) return [];
  const all = typeof output === "string" ? output.replace(/\n$/, "").split("\n") : [...output];
  return typeof output === "string" && output === "" ? [] : all;
}

/**
 * The session as a list of moments: each letter, each line, each exit status.
 * Letters keep a human rhythm: a little uneven, slower after a space or a
 * symbol. The unevenness comes from the letter's place, so a replay types the
 * same way every time.
 */
function timeline(steps: readonly TerminalStep[], typingMs: number) {
  const events: TerminalEvent[] = [];
  let at = 0;
  steps.forEach((step, index) => {
    at += THINK_MS;
    Array.from(step.command).forEach((char, place) => {
      const wobble = 0.65 + (((place * 7919 + index * 104729) % 97) / 97) * 0.7;
      const pause = /[\s|&;=/-]/.test(char) ? 1.8 : 1;
      at += typingMs * wobble * pause;
      events.push({ at, step: index, kind: "char" });
    });
    at += ENTER_MS;
    for (const _ of linesOf(step.output)) {
      at += LINE_MS;
      events.push({ at, step: index, kind: "line" });
    }
    if (step.exitCode !== undefined) {
      at += EXIT_MS;
      events.push({ at, step: index, kind: "exit" });
    }
  });
  return { events, total: at };
}

export type TerminalProps = Omit<ComponentProps<"div">, "children"> & {
  /** The commands and what they printed, in order. It is only shown: nothing is ever run. */
  session: readonly TerminalStep[];
  /** Text in the window's title bar, such as a shell and a folder. It also names the terminal unless `aria-label` is given. */
  title?: string;
  /** The prompt before each command. Default: "$" */
  prompt?: string;
  /** Average time to type one letter, in ms. Default: 38 */
  typingSpeed?: number;
  /** Wait until the terminal is in view before typing. With false it starts when it mounts. Default: true */
  startOnView?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof terminalMessages>;
};

/**
 * A read-only terminal session: commands are typed out at a human pace,
 * output lines follow, and each command ends with its exit status. Screen
 * readers and agents get the whole session at once; it never runs anything.
 */
export function Terminal({
  session,
  title,
  prompt = "$",
  typingSpeed = 38,
  startOnView = true,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: TerminalProps) {
  const t = useMessages("terminal", terminalMessages, labels);
  const { reduced } = useMotionPresets();
  const transcriptId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const { events, total } = useMemo(
    () => timeline(session, Math.max(1, typingSpeed)),
    [session, typingSpeed],
  );
  // How many moments are on screen. Under reduced motion, all of them.
  const [shown, setShown] = useState(reduced ? events.length : 0);
  const [status, setStatus] = useState<TerminalStatus>(reduced || events.length === 0 ? "done" : "idle");
  const runRef = useRef<{ stop: () => void } | null>(null);
  // Whether the session was already played or skipped, so coming into view does not start it again.
  const startedRef = useRef(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const play = () => {
    startedRef.current = true;
    runRef.current?.stop();
    setShown(0);
    setStatus("playing");
    // The run is on Motion's clock, so the site's Speed fader slows it too.
    runRef.current = animate(0, total, {
      duration: total / 1000,
      ease: "linear",
      onUpdate: (now) => {
        let count = 0;
        while (count < events.length && (events[count] as TerminalEvent).at <= now) count++;
        setShown(count);
      },
      onComplete: () => {
        setShown(events.length);
        setStatus("done");
      },
    });
  };
  const playRef = useRef(play);
  playRef.current = play;

  const skip = () => {
    startedRef.current = true;
    runRef.current?.stop();
    runRef.current = null;
    setShown(events.length);
    setStatus("done");
  };

  // A new session starts over: at once, or the first time the terminal is in view.
  useEffect(() => {
    runRef.current?.stop();
    if (reduced || events.length === 0) {
      setShown(events.length);
      setStatus("done");
      return;
    }
    if (!startOnView || typeof IntersectionObserver === "undefined") {
      playRef.current();
      return () => runRef.current?.stop();
    }
    startedRef.current = false;
    setShown(0);
    setStatus("idle");
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        if (!startedRef.current) playRef.current();
      },
      { threshold: 0.4 },
    );
    if (rootRef.current) observer.observe(rootRef.current);
    return () => {
      observer.disconnect();
      runRef.current?.stop();
    };
  }, [events, reduced, startOnView]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const commands = session.map((step) => step.command).filter((command) => command.trim() !== "");
  const agentSteps = useMemo(
    () =>
      session.map((step) => ({
        command: step.command,
        output: linesOf(step.output).join("\n"),
        exitCode: step.exitCode ?? null,
      })),
    [session],
  );

  const copy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      if (!navigator.clipboard) throw new Error("No clipboard");
      await navigator.clipboard.writeText(commands.join("\n"));
    } catch {
      // Refused, or no clipboard outside a secure context: nothing was copied.
      next = "failed";
    }
    setCopyState(next);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState("idle"), 1600);
  };

  // What is on screen for each step, counted from the moments shown.
  const progress = session.map(() => ({ chars: 0, lines: 0, exit: false }));
  for (const event of events.slice(0, shown)) {
    const entry = progress[event.step] as (typeof progress)[number];
    if (event.kind === "char") entry.chars++;
    else if (event.kind === "line") entry.lines++;
    else entry.exit = true;
  }
  // The step the cursor sits in while typing, or none when everything shows.
  const activeStep = status === "playing" ? (events[shown]?.step ?? -1) : -1;

  const iconButton = cn(
    "relative inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
    "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
    "hover:bg-foreground/8 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  );

  return (
    <TerminalRoot
      {...props}
      ref={rootRef}
      status={status}
      steps={agentSteps}
      onReplay={() => {
        if (reduced) return "Reduced motion is on, so the whole session is already shown.";
        play();
        return undefined;
      }}
      onSkip={() => {
        if (status === "done") return "The whole session is already shown.";
        skip();
        return undefined;
      }}
      aria-label={ariaLabel ?? title ?? t("label")}
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
        className,
      )}
    >
      <div className="flex h-11 items-center gap-3 border-b border-border bg-surface-2/50 pr-2 pl-4">
        <span aria-hidden="true" className="flex shrink-0 gap-1.5">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
        </span>
        <span className="min-w-0 flex-1 truncate text-center font-mono text-xs text-muted-foreground">{title}</span>
        <div className="flex shrink-0 items-center gap-0.5">
          {events.length > 0 && !reduced ? (
            status === "playing" ? (
              <button type="button" aria-label={t("skip")} onClick={skip} className={iconButton}>
                <FastForward aria-hidden="true" className="size-3.5" />
              </button>
            ) : status === "done" ? (
              <button
                type="button"
                aria-label={t("replay")}
                onClick={play}
                className={iconButton}
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
              </button>
            ) : null
          ) : null}
          {commands.length > 0 ? (
            <button
              type="button"
              aria-label={copyState === "copied" ? t("copied") : copyState === "failed" ? t("copyFailed") : t("copy")}
              onClick={() => void copy()}
              className={iconButton}
            >
              {copyState === "copied" ? (
                <Check aria-hidden="true" className="size-3.5 text-success" />
              ) : copyState === "failed" ? (
                <X aria-hidden="true" className="size-3.5 text-destructive" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5" />
              )}
            </button>
          ) : null}
          <span role="status" aria-live="polite" className="sr-only">
            {copyState === "copied" ? t("copied") : copyState === "failed" ? t("copyFailed") : ""}
          </span>
        </div>
      </div>

      {/* The whole session, at once, for screen readers. */}
      <div id={transcriptId} className="sr-only">
        {session.map((step, index) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: a session may repeat a command or a line, so the place is part of its identity
            key={`${index}-${step.command}`}
          >
            <p>{t("transcriptCommand", { command: step.command })}</p>
            {linesOf(step.output).map((line, place) => (
              <p
                // biome-ignore lint/suspicious/noArrayIndexKey: a session may repeat a command or a line, so the place is part of its identity
                key={`${place}-${line}`}
              >
                {line}
              </p>
            ))}
            {step.exitCode !== undefined ? <p>{t("transcriptExit", { code: step.exitCode })}</p> : null}
          </div>
        ))}
      </div>

      {/* Everything is laid out from the start and uncovered as it is typed,
          so the terminal never grows or rewraps while it plays. */}
      <div
        aria-hidden="true"
        className="px-4 py-3.5 font-mono text-[13px] leading-6 break-words whitespace-pre-wrap text-foreground"
      >
        {session.map((step, index) => {
          const seen = progress[index] as (typeof progress)[number];
          const chars = Array.from(step.command);
          const typed = chars.slice(0, seen.chars).join("");
          const rest = chars.slice(seen.chars).join("");
          const lines = linesOf(step.output);
          const begun = status === "done" || (activeStep >= 0 && index <= activeStep);
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: a session may repeat a command or a line, so the place is part of its identity
              key={`${index}-${step.command}`}
              className={cn(!begun && "invisible")}
            >
              <div>
                <span className="mr-2 text-muted-foreground select-none">{prompt}</span>
                <span>{typed}</span>
                {index === activeStep && seen.lines === 0 ? <Cursor typing /> : null}
                <span className="invisible">{rest}</span>
              </div>
              {lines.map((line, place) => (
                <motion.div
                  // biome-ignore lint/suspicious/noArrayIndexKey: a session may repeat a command or a line, so the place is part of its identity
                  key={`${place}-${line}`}
                  initial={false}
                  animate={place < seen.lines ? { opacity: 1, y: 0 } : { opacity: 0, y: reduced ? 0 : 3 }}
                  transition={{ duration: place < seen.lines ? 0.18 : 0, ease: EASE_OUT }}
                  className="text-muted-foreground"
                >
                  {line === "" ? " " : line}
                </motion.div>
              ))}
              {step.exitCode !== undefined ? (
                <motion.div
                  initial={false}
                  animate={seen.exit ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduced ? 1 : 0.9 }}
                  transition={{ duration: seen.exit ? 0.2 : 0, ease: EASE_OUT }}
                  className={cn(
                    "mt-0.5 mb-2 inline-flex h-5 origin-left items-center gap-1 rounded-full px-2 text-[11px] leading-none",
                    step.exitCode === 0
                      ? "bg-success/12 text-[color-mix(in_oklab,var(--success)_82%,var(--foreground))]"
                      : "bg-destructive/12 text-[color-mix(in_oklab,var(--destructive)_82%,var(--foreground))]",
                  )}
                >
                  {step.exitCode === 0 ? <Check className="size-3" /> : <X className="size-3" />}
                  {t("exitCode", { code: step.exitCode })}
                </motion.div>
              ) : null}
            </div>
          );
        })}
        <div className={cn(status !== "done" && session.length > 0 && "invisible")}>
          <span className="mr-2 text-muted-foreground select-none">{prompt}</span>
          <Cursor />
        </div>
      </div>
    </TerminalRoot>
  );
}

/** A block cursor that takes no room in the line, so the text never shifts. It blinks only while waiting. */
function Cursor({ typing = false }: { typing?: boolean }) {
  const { reduced } = useMotionPresets();
  return (
    <span className="relative inline-block w-0 align-baseline">
      <motion.span
        initial={{ opacity: 1 }}
        animate={typing || reduced ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
        transition={
          typing || reduced ? { duration: 0 } : { duration: 1.1, times: [0, 0.5, 0.5, 1], repeat: Number.POSITIVE_INFINITY }
        }
        className="absolute -bottom-[3px] left-px h-[1.15em] w-[0.6em] rounded-[2px] bg-foreground/80"
      />
    </span>
  );
}
