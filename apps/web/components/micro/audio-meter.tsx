"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Default English labels for AudioMeter. */
export const audioMeterMessages = {
  level: "Level",
  valueText: "{value}%, peak {peak}%",
  valueTextClipped: "{value}%, peak {peak}%, clipped",
  clip: "Clip",
  resetClip: "Reset clip indicator",
  clipped: "Clipped",
};

type MeterPrimitiveOptions = {
  level?: number;
  peak?: number;
  clipped?: boolean;
  onResetClip?: () => void;
  valueText?: (level: number, peak: number, clipped: boolean) => string;
};

const toShare = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 100);

const audioMeterPrimitive = definePrimitive({
  name: "audio-meter",
  options: {
    level: "number",
    peak: "number",
    clipped: "boolean",
    onResetClip: "callback",
    valueText: "value",
  },
  controlled: ["level", "peak", "clipped"],
  state: (options: MeterPrimitiveOptions) => ({
    level: toShare(options.level ?? 0),
    peak: toShare(options.peak ?? options.level ?? 0),
    clipped: Boolean(options.clipped),
  }),
  sync: (options: MeterPrimitiveOptions) => ({
    level: toShare(options.level ?? 0),
    peak: toShare(options.peak ?? options.level ?? 0),
    clipped: Boolean(options.clipped),
  }),
  api: (context) => ({
    /** Turns the clip indicator off and drops the held peak to the current level. */
    resetClip: () => {
      if (!context.store.get().clipped) {
        throw new Error("The audio meter has not clipped, so there is nothing to reset.");
      }
      context.options().onResetClip?.();
    },
    valueText: (level: number, peak: number, clipped: boolean) =>
      context.options().valueText?.(level, peak, clipped),
  }),
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ level: state.level, peak: state.peak, clipped: state.clipped }),
      attrs: (state) => ({ "data-clipped": state.clipped ? "" : undefined }),
    }),
    meter: slot({
      role: "meter",
      attrs: (state, { api }) => ({
        "aria-valuenow": String(state.level),
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuetext": api.valueText(state.level, state.peak, state.clipped),
      }),
    }),
    reset: slot({
      attrs: (state) => ({
        type: "button",
        // Stays focusable when there is nothing to reset, so focus never drops.
        "aria-disabled": state.clipped ? undefined : "true",
        "data-clipped": state.clipped ? "" : undefined,
      }),
      press: ({ api, store }) => {
        if (store.get().clipped) api.resetClip();
      },
    }),
  }),
  agent: {
    actions: ["resetClip"],
  },
});

const {
  Root: MeterRoot,
  Meter: MeterBar,
  Reset: MeterReset,
} = createParts(audioMeterPrimitive, { root: "div", meter: "div", reset: "button" });

export type AudioMeterVariant = "bars" | "scope";

export type AudioMeterProps = Omit<ComponentProps<"div">, "children"> & {
  /** Current signal level from 0 to 1; values at or above clipAt light the clip indicator. */
  level: number;
  /** Optional waveform samples from -1 to 1 for the scope variant, such as an AnalyserNode's time-domain data. */
  samples?: readonly number[];
  /** Visual style: segmented bars or a minimal oscilloscope line. Default: "bars" */
  variant?: AudioMeterVariant;
  /** Number of bar segments, 1 or more. Default: 24 */
  segments?: number;
  /** Level at which the clip indicator latches on. Default: 1 */
  clipAt?: number;
  /** Milliseconds the peak marker holds before falling back to the level. Default: 1200 */
  peakHoldMs?: number;
  /** Visible label that also names the meter. Without it, name the meter with `labels.level`; `aria-label` names only the group around it. */
  label?: string;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof audioMeterMessages>;
};

const SCOPE_WIDTH = 200;
const SCOPE_HEIGHT = 40;

function scopePath(samples: readonly number[] | undefined, level: number) {
  // Without samples, a calm sine whose height follows the level stands in.
  const points =
    samples && samples.length > 1
      ? samples
      : Array.from({ length: 64 }, (_, i) => Math.sin((i / 63) * Math.PI * 6) * Math.min(1, level));
  const last = points.length - 1;
  return points
    .map((sample, i) => {
      const x = (i / last) * SCOPE_WIDTH;
      const y = SCOPE_HEIGHT / 2 - Math.max(-1, Math.min(1, sample)) * (SCOPE_HEIGHT / 2 - 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

/**
 * Minimal monochrome level meter with segmented bars or an oscilloscope line,
 * a held peak marker, and a latching clip indicator. It reads levels you pass
 * in and never asks for microphone access.
 */
export function AudioMeter({
  level,
  samples,
  variant = "bars",
  segments = 24,
  clipAt = 1,
  peakHoldMs = 1200,
  label,
  labels,
  className,
  ...props
}: AudioMeterProps) {
  const t = useMessages("audio-meter", audioMeterMessages, labels);
  const hoverCapable = useHoverCapable();
  const labelId = useId();
  const safeLevel = Number.isFinite(level) ? Math.max(0, level) : 0;
  const [peak, setPeak] = useState(safeLevel);
  const [clipped, setClipped] = useState(safeLevel >= clipAt);
  const peakAtRef = useRef(0);

  useEffect(() => {
    const now = performance.now();
    setPeak((held) => {
      if (safeLevel >= held) {
        peakAtRef.current = now;
        return safeLevel;
      }
      return now - peakAtRef.current > peakHoldMs ? safeLevel : held;
    });
    if (safeLevel >= clipAt) setClipped(true);
  }, [safeLevel, clipAt, peakHoldMs]);

  // A steady or silent signal sends no new level, so the held peak needs its
  // own timer to fall back once the hold time is over.
  useEffect(() => {
    if (peak <= safeLevel) return;
    const wait = Math.max(0, peakHoldMs - (performance.now() - peakAtRef.current));
    const timer = setTimeout(() => setPeak(safeLevel), wait);
    return () => clearTimeout(timer);
  }, [peak, safeLevel, peakHoldMs]);

  const count = Math.max(1, Math.round(segments));
  const lit = Math.round(Math.min(1, safeLevel) * count);
  const peakIndex = Math.min(count, Math.round(Math.min(1, peak) * count)) - 1;
  const hotFrom = Math.floor(count * 0.85);

  return (
    <MeterRoot
      {...props}
      level={safeLevel}
      peak={peak}
      clipped={clipped}
      aria-labelledby={label ? labelId : props["aria-labelledby"]}
      onResetClip={() => {
        setClipped(false);
        peakAtRef.current = performance.now();
        setPeak(safeLevel);
      }}
      valueText={(value, held, isClipped) =>
        t(isClipped ? "valueTextClipped" : "valueText", { value, peak: held })
      }
      className={cn("flex w-full max-w-80 flex-col gap-1.5 text-xs", className)}
    >
      {(state) => (
        <>
          {label ? (
            <span id={labelId} className="font-medium text-muted-foreground">
              {label}
            </span>
          ) : null}
          <div className="flex items-center gap-2">
            <MeterBar
              aria-labelledby={label ? labelId : undefined}
              aria-label={label ? undefined : t("level")}
              className="relative flex h-6 min-w-0 flex-1 items-center"
            >
              {variant === "scope" ? (
                <svg
                  aria-hidden="true"
                  viewBox={`0 0 ${SCOPE_WIDTH} ${SCOPE_HEIGHT}`}
                  preserveAspectRatio="none"
                  className="h-full w-full overflow-visible text-foreground"
                >
                  <line
                    x1="0"
                    x2={SCOPE_WIDTH}
                    y1={SCOPE_HEIGHT / 2}
                    y2={SCOPE_HEIGHT / 2}
                    className="stroke-border"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={scopePath(samples, safeLevel)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : (
                <span aria-hidden="true" className="flex h-full w-full items-stretch gap-[2px]">
                  {Array.from({ length: count }, (_, i) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: segments are fixed positions.
                      key={i}
                      data-lit={i < lit ? "" : undefined}
                      data-peak={i === peakIndex && i >= lit ? "" : undefined}
                      data-hot={i >= hotFrom ? "" : undefined}
                      className={cn(
                        "min-w-0 flex-1 rounded-[2px] transition-[opacity,background-color] duration-75 motion-reduce:transition-none",
                        // The last segments are the danger zone: outlined at
                        // rest, solid at full strength once the level is in it.
                        i < lit
                          ? i >= hotFrom
                            ? "bg-foreground opacity-100"
                            : "bg-foreground opacity-60"
                          : i === peakIndex
                            ? "bg-foreground opacity-90"
                            : i >= hotFrom
                              ? "bg-foreground/5 inset-ring inset-ring-foreground/45"
                              : "bg-foreground opacity-10",
                      )}
                    />
                  ))}
                </span>
              )}
            </MeterBar>
            <MeterReset
              aria-label={t("resetClip")}
              className={cn(
                "inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full border px-2 font-mono text-[10px] font-medium tracking-wide uppercase",
                "transition-[background-color,color,border-color] duration-150",
                "border-border text-muted-foreground",
                "data-[clipped]:border-foreground data-[clipped]:bg-foreground data-[clipped]:text-background",
                hoverCapable && "hover:border-border-strong",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                "aria-disabled:cursor-default",
              )}
            >
              <span aria-hidden="true">{t("clip")}</span>
            </MeterReset>
          </div>
          <span className="sr-only" aria-live="polite" data-meter-status="">
            {state.clipped ? t("clipped") : ""}
          </span>
        </>
      )}
    </MeterRoot>
  );
}
