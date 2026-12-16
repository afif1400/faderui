"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useId } from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { EASE_IN_OUT, EASE_OUT } from "@/lib/ease";
import { formatNumber, useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for StatCard. */
export const statCardMessages = {
  up: "Up {change}",
  down: "Down {change}",
  flat: "No change",
};

/** Which way the figure moved. */
export type StatCardDirection = "up" | "down" | "flat";

/** Whether that move is good news, bad news, or neither. */
export type StatCardTone = "positive" | "negative" | "neutral";

type StatCardPrimitiveOptions = {
  value?: number;
  formatted?: string;
  change?: number | null;
  direction?: StatCardDirection | null;
  tone?: StatCardTone | null;
};

const read = (options: StatCardPrimitiveOptions) => ({
  value: options.value ?? 0,
  formatted: options.formatted ?? "",
  change: options.change ?? null,
  direction: options.direction ?? null,
  tone: options.tone ?? null,
});

const statCardPrimitive = definePrimitive({
  name: "stat-card",
  options: {
    value: "number",
    formatted: "string",
    change: "number",
    direction: "string",
    tone: "string",
  },
  // The number to compare with, the text a person sees, and what the move
  // means: "down" on a churn rate is good, and only the app knows that.
  controlled: ["value", "formatted", "change", "direction", "tone"],
  state: read,
  sync: read,
  api: () => ({}),
  slots: (slot) => ({
    root: slot({ role: "group" }),
    label: slot({}),
  }),
  agent: { actions: [] },
});

const { Root: StatCardRoot, Label: StatCardLabel } = createParts(statCardPrimitive, {
  root: "div",
  label: "span",
});

const TONE_OF: Record<StatCardDirection, StatCardTone> = {
  up: "positive",
  down: "negative",
  flat: "neutral",
};

const TONE_CLASSES: Record<StatCardTone, string> = {
  positive: "bg-success/12 text-success",
  negative: "bg-destructive/12 text-destructive",
  neutral: "bg-foreground/7 text-muted-foreground",
};

/** The digits sit in a flex row, which drops a plain space. */
const keepSpaces = (text: string) => text.replaceAll(" ", "\u00a0");

/** One arrow turns between the three directions, in degrees from pointing up. */
const ARROW_TURN: Record<StatCardDirection, number> = { up: 45, flat: 90, down: 135 };

const TREND_WIDTH = 100;
const TREND_HEIGHT = 48;
/** Room above and below the line, so its highest and lowest points are not cut. */
const TREND_PAD = 5;

/** The points as a smooth path that never rises above or dips below its own data. */
function trendPath(trend: readonly number[]) {
  const low = Math.min(...trend);
  const span = Math.max(...trend) - low;
  const step = TREND_WIDTH / (trend.length - 1);
  const ys = trend.map((value) =>
    span === 0 ? TREND_HEIGHT / 2 : TREND_HEIGHT - TREND_PAD - ((value - low) / span) * (TREND_HEIGHT - TREND_PAD * 2),
  );
  const slopes = ys.slice(1).map((y, index) => (y - (ys[index] as number)) / step);
  // Flat at every peak, dip and end; otherwise the harmonic mean of both sides.
  const tangents = ys.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  const at = (value: number) => value.toFixed(2);
  let line = `M0 ${at(ys[0] as number)}`;
  for (let index = 1; index < ys.length; index++) {
    const x = index * step;
    const y = ys[index] as number;
    const fromY = (ys[index - 1] as number) + ((tangents[index - 1] as number) * step) / 3;
    const toY = y - ((tangents[index] as number) * step) / 3;
    line += `C${at(x - (step * 2) / 3)} ${at(fromY)} ${at(x - step / 3)} ${at(toY)} ${at(x)} ${at(y)}`;
  }
  return { line, endY: ys[ys.length - 1] as number };
}

/** Draw-in of the line when the card first appears, in seconds. */
const DRAW_S = 0.7;

function Trend({ trend }: { trend: readonly number[] }) {
  const { reduced, layout } = useMotionPresets();
  const fillId = useId();
  const { line, endY } = trendPath(trend);
  const draw = { duration: DRAW_S, ease: EASE_IN_OUT };

  return (
    <div aria-hidden="true" data-stat-trend="" className="relative mt-4 mr-1 h-12 text-foreground">
      {/* A window slides in from the left while the line inside slides the other
          way by as much, so the line stands still and is uncovered. */}
      <motion.div
        initial={reduced ? false : { x: "-100%" }}
        animate={{ x: "0%" }}
        transition={draw}
        className="absolute inset-0 overflow-hidden"
      >
        <motion.div
          initial={reduced ? false : { x: "100%" }}
          animate={{ x: "0%" }}
          transition={draw}
          className="absolute inset-0"
        >
          <AnimatePresence initial={false}>
            <motion.svg
              key={line}
              viewBox={`0 0 ${TREND_WIDTH} ${TREND_HEIGHT}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="absolute inset-0 size-full"
            >
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="currentColor" stopOpacity="0.12" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${line}V${TREND_HEIGHT}H0Z`} fill={`url(#${fillId})`} />
              <path
                d={line}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </motion.svg>
          </AnimatePresence>
        </motion.div>
      </motion.div>
      {/* The latest reading rides to its new height on a spring. */}
      <motion.span
        initial={reduced ? false : { opacity: 0, y: endY }}
        animate={{ opacity: 1, y: endY }}
        transition={{ ...layout, opacity: { duration: 0.2, delay: reduced ? 0 : DRAW_S - 0.15 } }}
        className="absolute -top-1 -right-1 size-2 rounded-full bg-foreground ring-3 ring-card"
      />
    </div>
  );
}

export type StatCardProps = Omit<ComponentProps<"div">, "children"> & {
  /** Name of the figure; it also names the card for screen readers and agents. */
  label: string;
  /** Current figure; its digits roll to the new number when it changes. */
  value: number;
  /** Turns the value into the text shown, such as a currency. Default: the plain number */
  formatValue?: (value: number) => string;
  /** Change since the last period; its sign gives the direction. Leave it out to show no change. */
  change?: number;
  /** Turns the size of the change, without its sign, into the text shown. Default: a percentage */
  formatChange?: (size: number) => string;
  /** Whether the change is good news. Default: "positive" when up, "negative" when down, "neutral" when flat */
  tone?: StatCardTone;
  /** Recent readings, oldest first, drawn as a small line; needs at least two. */
  trend?: readonly number[];
  /** Localized change announcement overrides. */
  labels?: Partial<typeof statCardMessages>;
};

/**
 * Tile for one key figure with rolling digits, an arrow that turns with the
 * change, and an optional trend line that is uncovered from left to right.
 */
export function StatCard({
  label,
  value,
  formatValue,
  change,
  formatChange,
  tone,
  trend,
  labels,
  className,
  ...props
}: StatCardProps) {
  const t = useMessages("stat-card", statCardMessages, labels);
  const { locale } = useLocale();
  const { reduced, swap } = useMotionPresets();
  const labelId = useId();

  const formatted = formatValue ? formatValue(value) : formatNumber(value, locale);
  const direction = change === undefined ? null : change > 0 ? "up" : change < 0 ? "down" : "flat";
  const meaning = direction ? (tone ?? TONE_OF[direction]) : null;
  const size = Math.abs(change ?? 0);
  const sizeText = formatChange ? formatChange(size) : `${formatNumber(size, locale)}%`;

  return (
    <StatCardRoot
      {...props}
      value={value}
      formatted={formatted}
      change={change ?? null}
      direction={direction}
      tone={meaning}
      aria-labelledby={labelId}
      className={cn("w-full rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs", className)}
    >
      <div className="flex min-h-6 items-center justify-between gap-3">
        <StatCardLabel id={labelId} className="min-w-0 truncate text-sm font-medium text-muted-foreground">
          {label}
        </StatCardLabel>
        {direction && meaning ? (
          <span data-direction={direction} data-tone={meaning} className="inline-flex shrink-0 items-center gap-1.5">
            <span className="sr-only">{t(direction, { change: sizeText })}</span>
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-5 items-center justify-center rounded-full transition-colors duration-200",
                TONE_CLASSES[meaning],
              )}
            >
              <motion.span
                initial={false}
                animate={{ rotate: ARROW_TURN[direction] }}
                transition={reduced ? { duration: 0 } : swap}
                className="inline-flex"
              >
                <ArrowUp className="size-3" strokeWidth={2.5} />
              </motion.span>
            </span>
            <span aria-hidden="true">
              <RollingCounter value={size} format={() => keepSpaces(sizeText)} size="sm" />
            </span>
          </span>
        ) : null}
      </div>
      <RollingCounter value={value} format={() => keepSpaces(formatted)} size="lg" className="mt-2" />
      {trend && trend.length > 1 ? <Trend trend={trend} /> : null}
    </StatCardRoot>
  );
}
