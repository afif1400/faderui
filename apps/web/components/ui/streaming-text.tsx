"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { FastForward, Pause, Play, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { getMotionSpeed } from "@/lib/motion-speed";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `StreamingText`. */
export const streamingTextMessages = {
  regionLabel: "Streaming response",
  pause: "Pause",
  resume: "Resume",
  skip: "Skip",
  replay: "Replay",
  streamingStatus: "Streaming",
  pausedStatus: "Paused",
  completeStatus: "Complete",
};

/** Lifecycle state of `StreamingText`. */
export type StreamingStatus = "streaming" | "paused" | "complete";

/** Granularity unit for progressive text reveal. */
export type StreamingUnit = "word" | "char";

/** Per-token entrance animation style as text streams in. */
export type StreamingEffect = "blur" | "fade" | "none";

/** Trailing indicator style rendered while text is actively streaming. */
export type StreamingCursor = "line" | "dot" | "block" | "none";

type StreamingPrimitiveOptions = {
  text?: string;
  unit?: StreamingUnit;
  intervalMs?: number;
  instant?: boolean;
  onComplete?: () => void;
};

function tokenize(text: string, unit: StreamingUnit): string[] {
  if (!text) return [];
  if (unit === "char") return Array.from(text);
  return text.match(/\S+\s*|\s+/g) ?? [text];
}

const streamingTextPrimitive = definePrimitive({
  name: "streaming-text",
  options: {
    text: "string",
    unit: "string",
    intervalMs: "number",
    instant: "boolean",
    onComplete: "callback",
  },
  controlled: ["status", "revealedCount", "totalCount"],
  state: (options: StreamingPrimitiveOptions) => {
    const tokens = tokenize(options.text ?? "", (options.unit ?? "word") as StreamingUnit);
    const totalCount = tokens.length;
    const instant = Boolean(options.instant) || totalCount === 0;
    return {
      status: (instant ? "complete" : "streaming") as StreamingStatus,
      revealedCount: instant ? totalCount : 0,
      totalCount,
    };
  },
  sync: (options: StreamingPrimitiveOptions) => {
    const tokens = tokenize(options.text ?? "", (options.unit ?? "word") as StreamingUnit);
    const totalCount = tokens.length;
    if (options.instant || totalCount === 0) {
      return { status: "complete" as StreamingStatus, revealedCount: totalCount, totalCount };
    }
    return { totalCount };
  },
  api: (context) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;

    const clearTimer = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
    };

    const scheduleNext = () => {
      clearTimer();
      if (destroyed) return;
      const current = context.store.get();
      if (current.status !== "streaming" || current.revealedCount >= current.totalCount) return;
      const base = context.options().intervalMs ?? 36;
      const speed = Math.max(0.1, getMotionSpeed());
      const delay = Math.max(8, Math.round(base / speed));
      timer = setTimeout(() => {
        if (destroyed) return;
        const latest = context.store.get();
        if (latest.status !== "streaming") return;
        const nextCount = Math.min(latest.totalCount, latest.revealedCount + 1);
        const done = nextCount >= latest.totalCount;
        context.store.set({
          revealedCount: nextCount,
          status: done ? "complete" : "streaming",
        });
        if (done) {
          context.options().onComplete?.();
        } else {
          scheduleNext();
        }
      }, delay);
    };

    context.onDestroy(() => {
      destroyed = true;
      clearTimer();
    });

    if (context.store.get().status === "streaming") {
      scheduleNext();
    }

    const pause = () => {
      const current = context.store.get();
      if (current.status === "complete") {
        throw new Error("Stream is already complete.");
      }
      clearTimer();
      context.store.set({ status: "paused" });
    };

    const resume = () => {
      const current = context.store.get();
      if (current.status === "complete") {
        throw new Error("Stream is already complete; call restart to replay.");
      }
      context.store.set({ status: "streaming" });
      scheduleNext();
    };

    const complete = () => {
      const current = context.store.get();
      const wasDone = current.status === "complete";
      clearTimer();
      context.store.set({
        revealedCount: current.totalCount,
        status: "complete",
      });
      if (!wasDone) {
        context.options().onComplete?.();
      }
    };

    const restart = () => {
      clearTimer();
      const { instant } = context.options();
      const { totalCount } = context.store.get();
      if (instant || totalCount === 0) {
        context.store.set({ revealedCount: totalCount, status: "complete" });
        return;
      }
      context.store.set({ revealedCount: 0, status: "streaming" });
      scheduleNext();
    };

    return { pause, resume, complete, restart };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        status: state.status,
        revealedCount: state.revealedCount,
        totalCount: state.totalCount,
      }),
      attrs: (state) => ({
        "data-slot": "streaming-text",
        "data-status": state.status,
      }),
    }),
    toggle: slot({
      state: (state) => ({ status: state.status }),
      attrs: () => ({ type: "button" }),
      on: {
        click: (_event, { api, store }) => {
          const { status } = store.get();
          if (status === "complete") {
            api.restart();
          } else if (status === "paused") {
            api.resume();
          } else {
            api.pause();
          }
        },
      },
    }),
    skip: slot({
      state: (state) => ({ status: state.status }),
      attrs: (state) => ({
        type: "button",
        disabled: state.status === "complete" ? "" : undefined,
      }),
      on: {
        click: (_event, { api }) => {
          api.complete();
        },
      },
    }),
  }),
  agent: {
    actions: ["pause", "resume", "complete", "restart"],
  },
});

const {
  Root: StreamRoot,
  Toggle: StreamToggle,
  Skip: StreamSkip,
} = createParts(streamingTextPrimitive, {
  root: "div",
  toggle: "button",
  skip: "button",
});

export type StreamingTextProps = Omit<ComponentProps<"div">, "children"> & {
  /** Full text string revealed progressively over time. */
  text: string;
  /** Reveal unit per tick (`"word"` or `"char"`). Default: "word" */
  unit?: StreamingUnit;
  /** Per-token entrance animation (`"blur"`, `"fade"`, or `"none"`). Default: "blur" */
  effect?: StreamingEffect;
  /** Base delay between revealed units in milliseconds (scaled by Speed fader). Default: 36 */
  intervalMs?: number;
  /** Render the full text immediately without progressive reveal. Default: false */
  instant?: boolean;
  /** Show the trailing streaming indicator while active. Default: true */
  showCursor?: boolean;
  /** Trailing cursor style (`"line"`, `"dot"`, `"block"`, or `"none"`). Default: "line" */
  cursor?: StreamingCursor;
  /** Show inline progress hairline and pause/resume, skip, and replay controls. Default: false */
  showControls?: boolean;
  /** Callback invoked when the full text has finished revealing. */
  onComplete?: () => void;
  /** Play subtle confirm audio cue on completion and tick on controls. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof streamingTextMessages>;
};

const CHAR_ANIMATED_WINDOW = 14;

/**
 * Progressive token/word streaming text with GPU-composited blur-in / fade-in arrival,
 * Speed-fader-aware pacing, reduced-motion instant fallback, optional playback controls,
 * and native UI SDK agent actions.
 */
export function StreamingText({
  text,
  unit = "word",
  effect = "blur",
  intervalMs = 36,
  instant = false,
  showCursor = true,
  cursor = "line",
  showControls = false,
  onComplete,
  sound = false,
  labels,
  className,
  ...props
}: StreamingTextProps) {
  const t = useMessages("streaming-text", streamingTextMessages, labels);
  const { reduced } = useMotionPresets();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });
  const tokens = tokenize(text, unit);
  const resolvedInstant = instant || reduced;
  const animateTokens = !resolvedInstant && effect !== "none";

  return (
    <StreamRoot
      {...props}
      text={text}
      unit={unit}
      intervalMs={intervalMs}
      instant={resolvedInstant}
      onComplete={() => {
        onComplete?.();
        if (sound) playConfirm();
      }}
      className={cn("flex w-full flex-col gap-3", className)}
    >
      {(state) => {
        const isComplete = state.status === "complete";
        const isPaused = state.status === "paused";
        const progress =
          state.totalCount > 0 ? Math.min(100, (state.revealedCount / state.totalCount) * 100) : 100;
        const tokenDuration = Math.min(0.45, Math.max(0.12, 0.22 / Math.max(0.1, getMotionSpeed())));
        const showCaret = showCursor && cursor !== "none" && !isComplete;

        let settledText = "";
        let animatedSlice: string[] = [];
        let sliceOffset = 0;

        if (!animateTokens) {
          settledText = tokens.slice(0, state.revealedCount).join("");
        } else if (unit === "char") {
          sliceOffset = Math.max(0, state.revealedCount - CHAR_ANIMATED_WINDOW);
          settledText = tokens.slice(0, sliceOffset).join("");
          animatedSlice = tokens.slice(sliceOffset, state.revealedCount);
        } else {
          animatedSlice = tokens.slice(0, state.revealedCount);
        }

        return (
          <>
            <div className="min-h-[4.5rem] text-[14px] leading-[1.68] text-foreground whitespace-pre-wrap">
              {settledText ? <span>{settledText}</span> : null}
              {animatedSlice.map((token, idx) => {
                const tokenKey = `${unit}-${sliceOffset + idx}`;
                return (
                  <motion.span
                    key={tokenKey}
                    initial={
                      effect === "blur"
                        ? { opacity: 0, filter: "blur(4px)" }
                        : { opacity: 0 }
                    }
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    transition={{ duration: tokenDuration, ease: EASE_OUT }}
                    className="inline"
                  >
                    {token}
                  </motion.span>
                );
              })}
              {showCaret ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-block align-baseline",
                    cursor === "line" &&
                      "ml-0.5 h-[1.05em] w-[2px] translate-y-[0.14em] rounded-full bg-foreground/85",
                    cursor === "dot" &&
                      "ml-1 size-2 -translate-y-[0.06em] rounded-full bg-foreground/85",
                    cursor === "block" &&
                      "ml-0.5 h-[1em] w-[0.45em] translate-y-[0.12em] rounded-[2px] bg-fader-accent",
                    !isPaused && "animate-pulse motion-reduce:animate-none",
                  )}
                />
              ) : null}
            </div>

            <span className="sr-only" aria-live="polite">
              {isComplete
                ? t("completeStatus")
                : isPaused
                  ? t("pausedStatus")
                  : t("streamingStatus")}
            </span>

            {showControls ? (
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="h-px w-full overflow-hidden bg-border/80">
                  <div
                    className="h-full bg-foreground/55 transition-[width] duration-150 ease-[var(--ease-fader-out)] motion-reduce:transition-none"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-ink-3 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 rounded-full",
                          isComplete
                            ? "bg-success"
                            : isPaused
                              ? "bg-ink-3"
                              : "bg-foreground animate-pulse motion-reduce:animate-none",
                        )}
                      />
                      <span className="text-muted-foreground">
                        {isComplete
                          ? t("completeStatus")
                          : isPaused
                            ? t("pausedStatus")
                            : t("streamingStatus")}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {state.revealedCount}/{state.totalCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <StreamToggle
                      aria-label={isComplete ? t("replay") : isPaused ? t("resume") : t("pause")}
                      onClick={() => {
                        if (sound) playTick({ pitch: isPaused ? 1.08 : 0.94 });
                      }}
                      className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {isComplete ? (
                        <>
                          <RotateCcw className="size-3" aria-hidden="true" />
                          <span>{t("replay")}</span>
                        </>
                      ) : isPaused ? (
                        <>
                          <Play className="size-3" aria-hidden="true" />
                          <span>{t("resume")}</span>
                        </>
                      ) : (
                        <>
                          <Pause className="size-3" aria-hidden="true" />
                          <span>{t("pause")}</span>
                        </>
                      )}
                    </StreamToggle>

                    {!isComplete ? (
                      <StreamSkip
                        aria-label={t("skip")}
                        onClick={() => {
                          if (sound) playTick({ pitch: 1.15 });
                        }}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40"
                      >
                        <FastForward className="size-3" aria-hidden="true" />
                        <span>{t("skip")}</span>
                      </StreamSkip>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        );
      }}
    </StreamRoot>
  );
}
