"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Loader2, OctagonAlert, Shrink, TriangleAlert } from "lucide-react";
import { motion, type Transition } from "motion/react";
import { type ComponentProps, type FocusEvent, useMemo, useState } from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EASE_OUT } from "@/lib/ease";
import { formatNumber, useLocale, useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for ContextMeter. */
export const contextMeterMessages = {
  label: "Context",
  summary: "{label}: {percent}% used",
  summaryTone: "{label}: {percent}% used, {tone}",
  usedOfLimit: "{used} of {limit} tokens",
  percent: "{percent}%",
  system: "System",
  files: "Files",
  messages: "Messages",
  tools: "Tools",
  other: "Other",
  free: "Free",
  warning: "Nearly full",
  full: "Full",
  warningHint: "Older turns may be summarized soon.",
  fullHint: "The next turn may drop the oldest context.",
  compact: "Compact",
  compacting: "Compacting…",
  compactFailed: "Couldn't compact. Try again.",
  compacted: "Context compacted",
  toneNotice: "{label}: {tone}",
};

/** Where the tokens in the window come from. */
export type ContextMeterPart = "system" | "files" | "messages" | "tools";

/** How full the window is: plenty of room, nearly full, or full. */
export type ContextMeterTone = "ok" | "warning" | "full";

/** Tokens per source. Leave a source out when the app does not track it. */
export type ContextMeterBreakdown = Partial<Record<ContextMeterPart, number>>;

/** One row of the breakdown as an agent reads it. */
export type ContextMeterSlice = {
  /** Which source, or `other` for used tokens no source accounts for, or `free`. */
  part: ContextMeterPart | "other" | "free";
  /** The source's name, as shown. */
  label: string;
  /** Tokens it takes. */
  tokens: number;
};

const PARTS: readonly ContextMeterPart[] = ["system", "files", "messages", "tools"];

/** Each source a step lighter, so the parts read apart without colour. */
const PART_OPACITY: Record<ContextMeterSlice["part"], number> = {
  system: 0.9,
  files: 0.66,
  messages: 0.46,
  tools: 0.3,
  other: 0.18,
  free: 0,
};

type MeterOptions = {
  used?: number;
  limit?: number;
  percent?: number;
  tone?: ContextMeterTone;
  breakdown?: ContextMeterSlice[];
  disabled?: boolean;
  onCompact?: () => void | Promise<void>;
};

const read = (options: MeterOptions) => ({
  used: options.used ?? 0,
  limit: options.limit ?? 0,
  percent: options.percent ?? 0,
  tone: options.tone ?? "ok",
  breakdown: options.breakdown ?? [],
  disabled: Boolean(options.disabled),
});

/**
 * The meter with and without a compact action. An agent is offered `compact`
 * only when the app passes `onCompact`, so its snapshot never lists an action
 * that does nothing.
 */
function defineMeter(actions: "compact"[]) {
  return definePrimitive({
    name: "context-meter",
    options: {
      used: "number",
      limit: "number",
      percent: "number",
      tone: "string",
      breakdown: "value",
      disabled: "boolean",
      onCompact: "callback",
    },
    controlled: ["used", "limit", "percent", "tone", "breakdown", "compacting", "disabled"],
    state: (options: MeterOptions) => ({ ...read(options), compacting: false, compactFailed: false, compacted: false }),
    sync: read,
    api: (context) => {
      let destroyed = false;
      context.onDestroy(() => {
        destroyed = true;
      });
      return {
        /** Asks the app to compact the context; resolves once the app has done it. */
        compact: async () => {
          const { onCompact, disabled } = context.options();
          if (disabled) throw new Error("Context meter is disabled, so it cannot compact.");
          if (!onCompact) throw new Error("Context meter has no compact action.");
          if (context.store.get().compacting) throw new Error("Context meter is already compacting.");
          context.store.set({ compacting: true, compactFailed: false, compacted: false });
          let failed = false;
          try {
            await onCompact();
          } catch {
            failed = true;
          }
          if (destroyed) return;
          context.store.set({ compacting: false, compactFailed: failed, compacted: !failed });
          if (failed) throw new Error("The app could not compact the context.");
        },
      };
    },
    slots: (slot) => ({
      root: slot({
        role: "group",
        state: (state) => ({
          tone: state.tone,
          compacting: state.compacting,
          compactFailed: state.compactFailed,
          compacted: state.compacted,
        }),
        attrs: (state) => ({
          "data-tone": state.tone,
          "data-compacting": state.compacting ? "" : undefined,
        }),
      }),
      compact: slot({
        state: (state) => ({ compacting: state.compacting, compactFailed: state.compactFailed }),
        attrs: (state) => ({
          type: "button",
          disabled: state.disabled ? "" : undefined,
          "aria-busy": state.compacting ? "true" : undefined,
          "data-compacting": state.compacting ? "" : undefined,
        }),
        // A failure shows on the button and is announced; the rejection is for an agent's step.
        press: ({ api }) => {
          api.compact().catch(() => {});
        },
      }),
    }),
    agent: { actions },
  });
}

const withCompact = createParts(defineMeter(["compact"]), { root: "div", compact: "button" });
const readOnly = createParts(defineMeter([]), { root: "div", compact: "button" });

export type ContextMeterVariant = "ring" | "bar";

export type ContextMeterProps = Omit<ComponentProps<"div">, "children"> & {
  /** Tokens in the context window now. */
  used: number;
  /** Size of the context window in tokens. */
  limit: number;
  /** Tokens per source; used tokens no source accounts for show as Other. */
  breakdown?: ContextMeterBreakdown;
  /** Share of the window, from 0 to 1, at which the meter turns to its warning tone. Default: 0.8 */
  warnAt?: number;
  /** Share of the window, from 0 to 1, at which the meter reads full. Default: 0.95 */
  fullAt?: number;
  /** A ring beside the figure, or a short bar. Default: "ring" */
  variant?: ContextMeterVariant;
  /** Shows a Compact button in the breakdown and offers agents a `compact` action. Return a promise to show progress; a rejection shows as a failure. */
  onCompact?: () => void | Promise<void>;
  /** Disables the Compact button and the agent's compact action. Default: false */
  disabled?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof contextMeterMessages>;
};

const toneOf = (share: number, warnAt: number, fullAt: number): ContextMeterTone =>
  share >= Math.max(warnAt, fullAt) ? "full" : share >= warnAt ? "warning" : "ok";

const RING = 20;
const STROKE = 3;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Gap between two parts of the ring, as a share of the whole ring. */
const RING_GAP = 0.012;

/**
 * Compact meter for how much of a model's context window is in use: a ring or
 * bar split by source, a figure that rolls as it changes, warning and full
 * tones shown by icon and words as well as colour, a breakdown on hover,
 * focus and tap, and an optional Compact action.
 */
export function ContextMeter({
  used,
  limit,
  breakdown,
  warnAt = 0.8,
  fullAt = 0.95,
  variant = "ring",
  onCompact,
  disabled = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ContextMeterProps) {
  const t = useMessages("context-meter", contextMeterMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const [open, setOpen] = useState(false);
  const parts = onCompact ? withCompact : readOnly;
  const label = ariaLabel ?? t("label");

  const safeUsed = Math.max(0, Number.isFinite(used) ? used : 0);
  const safeLimit = Math.max(0, Number.isFinite(limit) ? limit : 0);
  const share = safeLimit > 0 ? Math.min(1, safeUsed / safeLimit) : safeUsed > 0 ? 1 : 0;
  const percent = Math.round(share * 100);
  const tone = toneOf(share, warnAt, fullAt);

  const slices = useMemo<ContextMeterSlice[]>(() => {
    const known = PARTS.filter((part) => (breakdown?.[part] ?? 0) > 0).map((part) => ({
      part,
      label: t(part),
      tokens: Math.max(0, breakdown?.[part] ?? 0),
    }));
    const counted = known.reduce((sum, slice) => sum + slice.tokens, 0);
    const other = Math.max(0, safeUsed - counted);
    return [
      ...known,
      ...(other > 0 ? [{ part: "other" as const, label: t("other"), tokens: other }] : []),
      { part: "free" as const, label: t("free"), tokens: Math.max(0, safeLimit - safeUsed) },
    ];
  }, [breakdown, safeUsed, safeLimit, t]);

  // Where each used part starts and how much of the window it takes, from 0 to 1.
  const total = Math.max(safeLimit, slices.reduce((sum, slice) => sum + (slice.part === "free" ? 0 : slice.tokens), 0));
  let start = 0;
  const arcs = slices
    .filter((slice) => slice.part !== "free")
    .map((slice) => {
      const size = total > 0 ? slice.tokens / total : 0;
      const arc = { ...slice, start, size };
      start += size;
      return arc;
    });

  const number = (value: number) => formatNumber(value, locale);
  const toneWords = tone === "ok" ? "" : t(tone);
  const summary = toneWords
    ? t("summaryTone", { label, percent, tone: toneWords })
    : t("summary", { label, percent });
  const transition: Transition = reduced ? { duration: 0 } : { duration: 0.6, ease: EASE_OUT };

  const openOnKeyboardFocus = (event: FocusEvent<HTMLButtonElement>) => {
    if (event.currentTarget.matches(":focus-visible")) setOpen(true);
  };

  return (
    <parts.Root
      {...props}
      used={safeUsed}
      limit={safeLimit}
      percent={percent}
      tone={tone}
      breakdown={slices}
      disabled={disabled}
      onCompact={onCompact}
      aria-label={label}
      className={cn("inline-flex", className)}
    >
      {(state) => (
        <>
          <Popover open={open} onOpenChange={setOpen} openOnHover delay={150} closeDelay={150}>
            <PopoverTrigger
              aria-label={summary}
              onFocus={openOnKeyboardFocus}
              className={cn(
                "h-8 gap-2 px-3 font-mono text-xs font-medium tabular-nums",
                tone === "warning" && "border-warning/45",
                tone === "full" && "border-destructive/50",
              )}
            >
              {variant === "ring" ? (
                <Ring arcs={arcs} tone={tone} transition={transition} />
              ) : (
                <Bar arcs={arcs} tone={tone} reduced={reduced} className="h-1.5 w-12" />
              )}
              <span aria-hidden="true" className="inline-flex items-center gap-1">
                <RollingCounter value={percent} format={(value) => t("percent", { percent: value })} size="sm" className="text-xs" />
                <ToneIcon tone={tone} />
              </span>
            </PopoverTrigger>
            <PopoverContent initialFocus="none" side="top" align="end" className="w-76 gap-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-foreground">{label}</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {t("usedOfLimit", { used: number(safeUsed), limit: number(safeLimit) })}
                </span>
              </div>
              <Bar arcs={arcs} tone={tone} reduced={reduced} className="h-2.5 w-full" />
              <ul className="flex flex-col gap-1.5 text-sm">
                {slices.map((slice) => (
                  <li key={slice.part} className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        slice.part === "free" ? "border border-dashed border-foreground/45" : "bg-foreground",
                      )}
                      style={slice.part === "free" ? undefined : { opacity: PART_OPACITY[slice.part] }}
                    />
                    <span className={cn("min-w-0 flex-1 truncate", slice.part === "free" && "text-muted-foreground")}>
                      {slice.label}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{number(slice.tokens)}</span>
                    <span className="w-10 text-end font-mono text-xs tabular-nums">
                      {t("percent", { percent: total > 0 ? Math.round((slice.tokens / total) * 100) : 0 })}
                    </span>
                  </li>
                ))}
              </ul>
              {tone !== "ok" ? (
                <p
                  className={cn(
                    "flex items-start gap-2 rounded-xl px-3 py-2 text-xs",
                    tone === "warning" ? "bg-warning/10" : "bg-destructive/10",
                  )}
                >
                  <ToneIcon tone={tone} className="mt-px size-3.5" />
                  <span>
                    <span className="font-medium text-foreground">{t(tone)}. </span>
                    <span className="text-muted-foreground">{t(tone === "warning" ? "warningHint" : "fullHint")}</span>
                  </span>
                </p>
              ) : null}
              {onCompact ? (
                <parts.Compact
                  className={cn(
                    "inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-foreground",
                    CHIP,
                    "transition-[background-color,border-color,scale] duration-150 ease-[var(--ease-fader-out)]",
                    "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    "disabled:cursor-not-allowed disabled:opacity-50 data-[compacting]:cursor-wait",
                  )}
                >
                  {/* Every label sits in one cell, so a longer one never moves the layout. */}
                  <span className="grid">
                    {(["compact", "compacting", "compactFailed"] as const).map((key) => {
                      const showing = state.compacting ? "compacting" : state.compactFailed ? "compactFailed" : "compact";
                      return (
                        <span
                          key={key}
                          aria-hidden={key === showing ? undefined : "true"}
                          className={cn(
                            "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150",
                            key === showing ? "opacity-100" : "invisible opacity-0",
                            key === "compactFailed" && "text-destructive",
                          )}
                        >
                          {key === "compacting" ? (
                            <Loader2 aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none" />
                          ) : key === "compact" ? (
                            <Shrink aria-hidden="true" className="size-3.5" />
                          ) : null}
                          {t(key)}
                        </span>
                      );
                    })}
                  </span>
                </parts.Compact>
              ) : null}
            </PopoverContent>
          </Popover>
          {/* Speaks when compacting starts and ends and when the tone changes, not on every new count. */}
          <span role="status" className="sr-only">
            {state.compacting
              ? t("compacting")
              : state.compactFailed
                ? t("compactFailed")
                : state.compacted
                  ? t("compacted")
                  : toneWords
                    ? t("toneNotice", { label, tone: toneWords })
                    : ""}
          </span>
        </>
      )}
    </parts.Root>
  );
}

function ToneIcon({ tone, className }: { tone: ContextMeterTone; className?: string }) {
  if (tone === "ok") return null;
  const Icon = tone === "warning" ? TriangleAlert : OctagonAlert;
  return (
    <Icon
      aria-hidden="true"
      className={cn("size-3 shrink-0", tone === "warning" ? "text-warning" : "text-destructive", className)}
    />
  );
}

type Arc = ContextMeterSlice & { start: number; size: number };

const TONE_STROKE: Record<ContextMeterTone, string> = {
  ok: "text-foreground",
  warning: "text-warning",
  full: "text-destructive",
};

/** Each used part is its own arc; they sweep to their new spans together. */
function Ring({
  arcs,
  tone,
  transition,
}: {
  arcs: Arc[];
  tone: ContextMeterTone;
  transition: Transition;
}) {
  return (
    <svg
      aria-hidden="true"
      width={RING}
      height={RING}
      viewBox={`0 0 ${RING} ${RING}`}
      className={cn("-rotate-90 shrink-0", TONE_STROKE[tone])}
    >
      <circle
        cx={RING / 2}
        cy={RING / 2}
        r={RADIUS}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.14}
        strokeWidth={STROKE}
        // A full window shows a broken track, so full reads without colour too.
        strokeDasharray={tone === "full" ? "1.5 1.5" : undefined}
      />
      {arcs.map((arc) => {
        const gap = arcs.length > 1 && arc.size > RING_GAP * 2 ? RING_GAP : 0;
        const length = Math.max(0, arc.size - gap) * CIRCUMFERENCE;
        return (
          <motion.circle
            key={arc.part}
            cx={RING / 2}
            cy={RING / 2}
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={STROKE}
            strokeLinecap="butt"
            style={{ opacity: tone === "ok" ? PART_OPACITY[arc.part] : 0.35 + PART_OPACITY[arc.part] * 0.65 }}
            initial={false}
            animate={{
              strokeDasharray: `${length} ${CIRCUMFERENCE}`,
              strokeDashoffset: -arc.start * CIRCUMFERENCE,
            }}
            transition={transition}
          />
        );
      })}
    </svg>
  );
}

/** A track with each used part laid end to end, moved and sized with transforms only. */
function Bar({
  arcs,
  tone,
  reduced,
  className,
}: {
  arcs: Arc[];
  tone: ContextMeterTone;
  reduced: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-full bg-foreground/10",
        TONE_STROKE[tone],
        tone === "full" &&
          "bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,currentColor_22%,transparent)_0_3px,transparent_3px_6px)]",
        className,
      )}
    >
      {arcs.map((arc) => (
        <motion.span
          key={arc.part}
          className="absolute inset-0 origin-left bg-current"
          style={{ opacity: tone === "ok" ? PART_OPACITY[arc.part] : 0.35 + PART_OPACITY[arc.part] * 0.65 }}
          initial={false}
          animate={{ x: `${arc.start * 100}%`, scaleX: arc.size }}
          transition={reduced ? { duration: 0 } : { duration: 0.6, ease: EASE_OUT }}
        />
      ))}
    </span>
  );
}
