"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { FastForward, Pause, Play, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP, LIT } from "@/lib/material";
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
  return text.match(/\S+[ \t]*|\n+|[ \t]+/g) ?? [text];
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

    const unsubscribe = context.store.subscribe(() => {
      if (destroyed) return;
      const next = context.store.get();
      if (
        !context.options().instant &&
        next.status === "complete" &&
        next.totalCount > next.revealedCount
      ) {
        context.store.set({ status: "streaming" });
        scheduleNext();
      } else if (next.status === "streaming" && timer === undefined) {
        scheduleNext();
      }
    });
    context.onDestroy(() => {
      unsubscribe();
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
        if (totalCount > 0) context.options().onComplete?.();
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

type MarkdownBlock =
  | { id: string; kind: "paragraph"; text: string }
  | { id: string; kind: "heading"; text: string }
  | { id: string; kind: "list"; items: { id: string; text: string }[] }
  | { id: string; kind: "code"; lang: string; code: string };

function parseStreamingMarkdown(source: string): MarkdownBlock[] {
  const lines = source.split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.trimStart().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const startLine = i;
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trimStart().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({
        id: `code-${startLine}`,
        kind: "code",
        lang,
        code: codeLines.join("\n"),
      });
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        id: `h-${i}`,
        kind: "heading",
        text: headingMatch[1] ?? "",
      });
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line.trimStart())) {
      const startLine = i;
      const items: { id: string; text: string }[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? "").trimStart())) {
        items.push({
          id: `li-${i}`,
          text: (lines[i] ?? "").trimStart().replace(/^[-*]\s+/, ""),
        });
        i += 1;
      }
      blocks.push({ id: `ul-${startLine}`, kind: "list", items });
      continue;
    }

    const startLine = i;
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() !== "" &&
      !(lines[i] ?? "").trimStart().startsWith("```") &&
      !/^#{1,3}\s+/.test(lines[i] ?? "") &&
      !/^[-*]\s+/.test((lines[i] ?? "").trimStart())
    ) {
      paraLines.push(lines[i] ?? "");
      i += 1;
    }
    blocks.push({
      id: `p-${startLine}`,
      kind: "paragraph",
      text: paraLines.join(" "),
    });
  }

  return blocks;
}

type InlineSegment =
  | { kind: "text"; value: string; offset: number }
  | { kind: "bold"; value: string; offset: number }
  | { kind: "code"; value: string; offset: number };

function parseStreamingInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let i = 0;
  let plainStart = 0;

  const flushPlain = (end: number) => {
    if (end > plainStart) {
      segments.push({ kind: "text", value: text.slice(plainStart, end), offset: plainStart });
    }
  };

  while (i < text.length) {
    if (text[i] === "`") {
      flushPlain(i);
      const close = text.indexOf("`", i + 1);
      if (close === -1) {
        const inner = text.slice(i + 1);
        if (inner) segments.push({ kind: "code", value: inner, offset: i });
        plainStart = text.length;
        break;
      }
      const inner = text.slice(i + 1, close);
      if (inner) segments.push({ kind: "code", value: inner, offset: i });
      i = close + 1;
      plainStart = i;
      continue;
    }

    if (text[i] === "*" && text[i + 1] === "*") {
      flushPlain(i);
      const close = text.indexOf("**", i + 2);
      if (close === -1) {
        const inner = text.slice(i + 2);
        if (inner) segments.push({ kind: "bold", value: inner, offset: i });
        plainStart = text.length;
        break;
      }
      const inner = text.slice(i + 2, close);
      if (inner) segments.push({ kind: "bold", value: inner, offset: i });
      i = close + 2;
      plainStart = i;
      continue;
    }

    i += 1;
  }

  flushPlain(text.length);
  return segments;
}

function renderAnimatedWords(
  text: string,
  keyPrefix: string,
  animate: boolean,
  effect: StreamingEffect,
  duration: number,
): ReactNode {
  if (!animate) return text;
  const words = text.match(/\S+\s*|\s+/g) ?? [text];
  let offset = 0;
  return words.map((word) => {
    const start = offset;
    offset += word.length;
    return (
      <motion.span
        key={`${keyPrefix}-${start}`}
        initial={
          effect === "blur"
            ? { opacity: 0.06, filter: "blur(6px)" }
            : { opacity: 0 }
        }
        animate={{ opacity: 1, filter: "blur(0px)" }}
        transition={{ duration, ease: EASE_OUT }}
        className="inline"
      >
        {word}
      </motion.span>
    );
  });
}

function renderInlineSegments(
  text: string,
  keyPrefix: string,
  animate: boolean,
  effect: StreamingEffect,
  duration: number,
): ReactNode[] {
  return parseStreamingInline(text).map((seg) => {
    const segKey = `${keyPrefix}-${seg.kind}-${seg.offset}`;
    if (seg.kind === "code") {
      if (!animate) {
        return (
          <code
            key={segKey}
            className="rounded-md border border-border/80 bg-surface-2 px-1.5 py-[1px] font-mono text-[12.5px] text-foreground"
          >
            {seg.value}
          </code>
        );
      }
      return (
        <motion.code
          key={segKey}
          initial={
            effect === "blur"
              ? { opacity: 0.06, filter: "blur(5px)" }
              : { opacity: 0 }
          }
          animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration, ease: EASE_OUT }}
          className="rounded-md border border-border/80 bg-surface-2 px-1.5 py-[1px] font-mono text-[12.5px] text-foreground"
        >
          {seg.value}
        </motion.code>
      );
    }
    if (seg.kind === "bold") {
      return (
        <strong key={segKey} className="font-semibold text-foreground">
          {renderAnimatedWords(seg.value, segKey, animate, effect, duration)}
        </strong>
      );
    }
    return (
      <span key={segKey}>
        {renderAnimatedWords(seg.value, segKey, animate, effect, duration)}
      </span>
    );
  });
}

function StreamingCaret({
  cursor,
  isPaused,
}: {
  cursor: Exclude<StreamingCursor, "none">;
  isPaused: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block align-baseline",
        cursor === "line" &&
          "ml-0.5 h-[1.05em] w-[2px] translate-y-[0.14em] rounded-full bg-foreground/80",
        cursor === "dot" &&
          "ml-1 size-1.5 -translate-y-[0.06em] rounded-full bg-foreground/85",
        cursor === "block" &&
          "ml-0.5 h-[1em] w-[0.45em] translate-y-[0.12em] rounded-[2px] bg-fader-accent",
        !isPaused && "animate-pulse motion-reduce:animate-none",
      )}
    />
  );
}

export type StreamingTextProps = Omit<ComponentProps<"div">, "children"> & {
  /** Full text or Markdown string revealed progressively over time. */
  text: string;
  /** Parse streaming-safe Markdown (paragraphs, bold, inline code, lists, fenced code). Default: true */
  markdown?: boolean;
  /** Reveal unit per tick (`"word"` or `"char"`). Default: "word" */
  unit?: StreamingUnit;
  /** Per-token entrance animation (`"blur"`, `"fade"`, or `"none"`). Default: "blur" */
  effect?: StreamingEffect;
  /** Base delay between revealed units in milliseconds (scaled by Speed fader). The delay never goes below 8 ms, so use `instant` to show the text at once. Default: 36 */
  intervalMs?: number;
  /** Render the full text immediately without progressive reveal. Default: false */
  instant?: boolean;
  /** Show the trailing streaming indicator while active. Default: true */
  showCursor?: boolean;
  /** Trailing cursor style (`"line"`, `"dot"`, `"block"`, or `"none"`). Default: "dot" */
  cursor?: StreamingCursor;
  /** Show optional inline progress hairline and pause/resume, skip, and replay controls. Default: false */
  showControls?: boolean;
  /** Callback invoked when the full text has finished revealing. Runs again after a replay, and each time the reveal catches up with `text` that has grown. */
  onComplete?: () => void;
  /** Play subtle confirm audio cue on completion and tick on controls. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof streamingTextMessages>;
};

const CHAR_ANIMATED_WINDOW = 14;

/**
 * Production-ready streaming Markdown and text renderer with zero-flicker incomplete
 * syntax handling, GPU-composited blur-in / fade-in token arrival, Speed-fader pacing,
 * reduced-motion instant fallback, and native UI SDK agent actions.
 */
export function StreamingText({
  text,
  markdown = true,
  unit = "word",
  effect = "blur",
  intervalMs = 36,
  instant = false,
  showCursor = true,
  cursor = "dot",
  showControls = false,
  onComplete,
  sound = false,
  labels,
  className,
  role = "group",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: StreamingTextProps) {
  const t = useMessages("streaming-text", streamingTextMessages, labels);
  const { reduced } = useMotionPresets();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });
  const tokens = tokenize(text, unit);
  const resolvedInstant = instant || reduced;
  const animateTokens = !resolvedInstant && effect !== "none";

  const completedTextRef = useRef<string | null>(null);
  const handleComplete = () => {
    completedTextRef.current = text;
    onComplete?.();
    if (sound) playConfirm();
  };
  const handleCompleteRef = useRef(handleComplete);
  handleCompleteRef.current = handleComplete;

  // Instant text (or reduced motion) never runs the reveal timer that reports completion, so
  // report it here, once for each text.
  useEffect(() => {
    if (!resolvedInstant || !text || completedTextRef.current === text) return;
    handleCompleteRef.current();
  }, [resolvedInstant, text]);

  return (
    <StreamRoot
      {...props}
      text={text}
      unit={unit}
      intervalMs={intervalMs}
      instant={resolvedInstant}
      onComplete={handleComplete}
      role={role}
      aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : t("regionLabel"))}
      aria-labelledby={ariaLabelledBy}
      className={cn("flex w-full flex-col gap-3", className)}
    >
      {(state) => {
        const isComplete = state.status === "complete";
        const isPaused = state.status === "paused";
        const visibleText = tokens.slice(0, state.revealedCount).join("");
        const progress =
          state.totalCount > 0 ? Math.min(100, (state.revealedCount / state.totalCount) * 100) : 100;
        const tokenDuration = Math.min(
          0.6,
          Math.max(0.18, 0.34 / Math.max(0.1, getMotionSpeed())),
        );
        const showCaret = showCursor && cursor !== "none" && !isComplete;
        const caret = showCaret ? <StreamingCaret cursor={cursor} isPaused={isPaused} /> : null;

        let body: ReactNode;

        if (markdown) {
          const blocks = parseStreamingMarkdown(visibleText);
          body = (
            <div className="flex flex-col gap-3 text-[14px] leading-[1.7] text-foreground">
              {blocks.length === 0 && caret ? <p>{caret}</p> : null}
              {blocks.map((block, bIdx) => {
                const isLast = bIdx === blocks.length - 1;
                if (block.kind === "heading") {
                  return (
                    <h4 key={block.id} className="text-[14.5px] font-semibold tracking-tight text-foreground">
                      {renderInlineSegments(
                        block.text,
                        block.id,
                        animateTokens,
                        effect,
                        tokenDuration,
                      )}
                      {isLast ? caret : null}
                    </h4>
                  );
                }
                if (block.kind === "list") {
                  return (
                    <ul
                      key={block.id}
                      className="flex flex-col gap-1.5 pl-4.5 list-disc marker:text-ink-3"
                    >
                      {block.items.map((item, iIdx) => (
                        <motion.li
                          key={item.id}
                          initial={animateTokens ? { opacity: 0 } : false}
                          animate={{ opacity: 1 }}
                          transition={{ duration: tokenDuration * 0.7, ease: EASE_OUT }}
                          className="text-foreground/95"
                        >
                          {renderInlineSegments(
                            item.text,
                            item.id,
                            animateTokens,
                            effect,
                            tokenDuration,
                          )}
                          {isLast && iIdx === block.items.length - 1 ? caret : null}
                        </motion.li>
                      ))}
                    </ul>
                  );
                }
                if (block.kind === "code") {
                  return (
                    <motion.div
                      key={block.id}
                      initial={
                        animateTokens
                          ? { opacity: 0, y: 4 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: tokenDuration * 0.85, ease: EASE_OUT }}
                      className="overflow-hidden rounded-xl border border-border bg-card/90"
                    >
                      {block.lang ? (
                        <div className="border-b border-border/70 bg-surface-2/40 px-3 py-1 font-mono text-[10.5px] text-ink-3">
                          {block.lang}
                        </div>
                      ) : null}
                      <pre className="overflow-x-auto px-3.5 py-2.5 font-mono text-[12px] leading-[1.6] text-foreground">
                        <code>
                          {renderAnimatedWords(
                            block.code,
                            block.id,
                            animateTokens,
                            effect,
                            tokenDuration,
                          )}
                          {isLast ? caret : null}
                        </code>
                      </pre>
                    </motion.div>
                  );
                }
                return (
                  <p key={block.id}>
                    {renderInlineSegments(
                      block.text,
                      block.id,
                      animateTokens,
                      effect,
                      tokenDuration,
                    )}
                    {isLast ? caret : null}
                  </p>
                );
              })}
            </div>
          );
        } else {
          let settledText = "";
          const animatedItems: { id: string; value: string }[] = [];

          if (!animateTokens) {
            settledText = visibleText;
          } else {
            const startIdx =
              unit === "char" ? Math.max(0, state.revealedCount - CHAR_ANIMATED_WINDOW) : 0;
            if (startIdx > 0) {
              settledText = tokens.slice(0, startIdx).join("");
            }
            for (let i = startIdx; i < state.revealedCount; i += 1) {
              animatedItems.push({ id: `${unit}-${i}`, value: tokens[i] ?? "" });
            }
          }

          body = (
            <div className="text-[14px] leading-[1.7] text-foreground whitespace-pre-wrap">
              {settledText ? <span>{settledText}</span> : null}
              {animatedItems.map((item) => (
                <motion.span
                  key={item.id}
                  initial={
                    effect === "blur"
                      ? { opacity: 0.06, filter: "blur(6px)" }
                      : { opacity: 0 }
                  }
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  transition={{ duration: tokenDuration, ease: EASE_OUT }}
                  className="inline"
                >
                  {item.value}
                </motion.span>
              ))}
              {caret}
            </div>
          );
        }

        return (
          <>
            {body}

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
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-background focus-visible:outline-2 focus-visible:outline-ring ${LIT}`}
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
                        className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 ${CHIP}`}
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
