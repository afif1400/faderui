"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { type MotionValue, motion, useSpring, useTransform } from "motion/react";
import { type ComponentProps, useEffect, useId } from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { EASE_OUT, SPRING_GLIDE } from "@/lib/ease";
import { formatNumber, useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for Gauge. */
export const gaugeMessages = {
  valueText: "{value}",
  valueTextUnit: "{value} {unit}",
  valueTextZone: "{value}, {zone}",
  valueTextUnitZone: "{value} {unit}, {zone}",
};

/** Colour of a zone. The zone's name always says the same thing in words. */
export type GaugeTone = "neutral" | "accent" | "success" | "warning" | "destructive";

/** A named stretch of the range, such as "Normal" from 60 to 80. */
export type GaugeZone = {
  /** Where the zone starts, in the gauge's units. */
  from: number;
  /** Where the zone ends, in the gauge's units. A value on the boundary belongs to the later zone. */
  to: number;
  /** The zone's name, shown under the value and read with it. */
  label: string;
  /** Colour of the zone's band and of the arc while the value is in it. Default: "neutral" */
  tone?: GaugeTone;
};

/** The shape of the dial. */
export type GaugeVariant = "half" | "circle";

type GaugePrimitiveOptions = {
  value?: number;
  min?: number;
  max?: number;
  unit?: string | null;
  zone?: string | null;
  formatted?: string;
};

const read = (options: GaugePrimitiveOptions) => ({
  value: options.value ?? 0,
  min: options.min ?? 0,
  max: options.max ?? 100,
  unit: options.unit ?? null,
  zone: options.zone ?? null,
  formatted: options.formatted ?? "",
});

const gaugePrimitive = definePrimitive({
  name: "gauge",
  options: {
    value: "number",
    min: "number",
    max: "number",
    unit: "string",
    zone: "string",
    formatted: "string",
  },
  // A reading, not something a person sets: the agent reads it all and has
  // nothing to operate. The zone is the reason this is not the plain `meter`
  // primitive, whose entry carries the value and range but not the zone.
  controlled: ["value", "min", "max", "unit", "zone", "formatted"],
  state: read,
  sync: read,
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      role: "meter",
      attrs: (state) => {
        const low = Math.min(state.min, state.max);
        const high = Math.max(state.min, state.max);
        return {
          "aria-valuemin": String(low),
          "aria-valuemax": String(high),
          "aria-valuenow": String(Math.min(high, Math.max(low, state.value))),
        };
      },
    }),
  }),
  agent: { actions: [] },
});

const { Root: GaugeRoot } = createParts(gaugePrimitive, { root: "div" });

const TONE_STROKE: Record<GaugeTone, string> = {
  neutral: "text-foreground/70",
  accent: "text-fader-accent",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

const TONE_TEXT: Record<GaugeTone, string> = {
  neutral: "text-muted-foreground",
  accent: "text-fader-accent",
  success: "text-success",
  warning: "text-foreground",
  destructive: "text-destructive",
};

/** Where the dial starts and how far it sweeps, in degrees clockwise from twelve o'clock. */
const DIALS: Record<GaugeVariant, { start: number; sweep: number }> = {
  half: { start: -90, sweep: 180 },
  circle: { start: -135, sweep: 270 },
};

const SIZE = 200;
const CENTER = SIZE / 2;
/** Radius of the middle of the value arc. */
const RADIUS = 78;
/** Thickness of the value arc. */
const STROKE = 12;
/** Radius of the thin zone bands, just outside the arc. */
const BAND_RADIUS = 94;

/** A point on a circle, from an angle in degrees clockwise from twelve o'clock. */
function polar(radius: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function arcPath(radius: number, from: number, to: number) {
  const a = polar(radius, from);
  const b = polar(radius, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${a.x.toFixed(2)} ${a.y.toFixed(2)}A${radius} ${radius} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** Half of a ring, from twelve o'clock clockwise to six, as a filled shape. */
const HALF_RING = (() => {
  const outer = RADIUS + STROKE / 2;
  const inner = RADIUS - STROKE / 2;
  return [
    `M${CENTER} ${CENTER - outer}`,
    `A${outer} ${outer} 0 0 1 ${CENTER} ${CENTER + outer}`,
    `L${CENTER} ${CENTER + inner}`,
    `A${inner} ${inner} 0 0 0 ${CENTER} ${CENTER - inner}`,
    "Z",
  ].join("");
})();

/** The zone a value falls in: the last zone whose range holds it, so a shared boundary belongs to the later one. */
function zoneOf(value: number, zones: readonly GaugeZone[]) {
  let found: GaugeZone | undefined;
  for (const zone of zones) {
    const low = Math.min(zone.from, zone.to);
    const high = Math.max(zone.from, zone.to);
    if (value >= low && value <= high) found = zone;
  }
  return found;
}

/** One half of the arc, turning out from under a clip that shows only the right half. */
function HalfRing({ turn }: { turn: MotionValue<number> }) {
  return (
    <div className="absolute inset-0 [clip-path:inset(0_0_0_50%)]">
      <motion.div className="absolute inset-0" style={{ rotate: turn }}>
        <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full">
          <path d={HALF_RING} fill="currentColor" />
        </svg>
      </motion.div>
    </div>
  );
}

export type GaugeProps = Omit<ComponentProps<"div">, "children"> & {
  /** Name of the reading; it also names the gauge for screen readers and agents. Pass `aria-label` instead when it should not show. */
  label?: string;
  /** Current reading. A value past either end pins the needle at that end and is still shown as it is. */
  value: number;
  /** Lowest value on the dial. Default: 0 */
  min?: number;
  /** Highest value on the dial. When it equals `min` the needle rests at the start. Default: 100 */
  max?: number;
  /** Unit shown after the value and read with it, such as "°C" or "%". */
  unit?: string;
  /** Turns the value into the text shown and read. Default: the number in the page's locale */
  formatValue?: (value: number) => string;
  /** Named stretches of the range. The zone that holds the value colours the arc and is named under it. */
  zones?: readonly GaugeZone[];
  /** Half dial, or a three-quarter ring. Default: "half" */
  variant?: GaugeVariant;
  /** Show the lowest and highest values at the two ends of the dial. Default: true */
  showRange?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof gaugeMessages>;
};

/**
 * A dial for one reading in a known range, with named zones. A needle and a
 * filled arc glide to each new value on transforms alone, the digits roll,
 * and the zone that holds the value is named in words under it.
 */
export function Gauge({
  label,
  value,
  min = 0,
  max = 100,
  unit,
  formatValue,
  zones = [],
  variant = "half",
  showRange = true,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: GaugeProps) {
  const t = useMessages("gauge", gaugeMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const { start, sweep } = DIALS[variant];

  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const span = high - low;
  const fraction = span === 0 ? 0 : (Math.min(high, Math.max(low, value)) - low) / span;
  const format = (num: number) => (formatValue ? formatValue(num) : formatNumber(num, locale));
  const formatted = format(value);
  const zone = zoneOf(value, zones);
  const tone = zone?.tone ?? (zones.length ? "neutral" : "accent");
  const valueText = zone
    ? unit
      ? t("valueTextUnitZone", { value: formatted, unit, zone: zone.label })
      : t("valueTextZone", { value: formatted, zone: zone.label })
    : unit
      ? t("valueTextUnit", { value: formatted, unit })
      : t("valueText", { value: formatted });

  // One spring for the turn; the needle and both halves of the arc read it.
  const turn = useSpring(fraction * sweep, SPRING_GLIDE);
  useEffect(() => {
    if (reduced) turn.jump(fraction * sweep);
    else turn.set(fraction * sweep);
  }, [fraction, sweep, reduced, turn]);
  // The arc is two half rings turning out from under a clip, so it fills on
  // `rotate` alone: the first half covers 0 to 180 degrees, the second the rest.
  const firstTurn = useTransform(turn, (deg) => Math.min(180, Math.max(0, deg)) - 180);
  const secondTurn = useTransform(turn, (deg) => Math.min(180, Math.max(0, deg - 180)) - 180);
  const needleTurn = useTransform(turn, (deg) => start + deg);
  const hasSecondHalf = sweep > 180;

  const bands = zones.flatMap((band) => {
    if (span === 0) return [];
    const from = (Math.min(high, Math.max(low, Math.min(band.from, band.to))) - low) / span;
    const to = (Math.min(high, Math.max(low, Math.max(band.from, band.to))) - low) / span;
    if (to <= from) return [];
    // A hair of space between neighbouring bands keeps them apart.
    return [{ band, d: arcPath(BAND_RADIUS, start + from * sweep + 0.8, start + to * sweep - 0.8) }];
  });

  return (
    <GaugeRoot
      {...props}
      value={value}
      min={min}
      max={max}
      unit={unit ?? null}
      zone={zone?.label ?? null}
      formatted={formatted}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : label ? labelId : props["aria-labelledby"]}
      aria-valuetext={valueText}
      data-variant={variant}
      data-tone={tone}
      className={cn(
        "inline-flex w-full max-w-64 flex-col items-center rounded-2xl border border-border bg-card px-5 pt-4 pb-5 text-card-foreground shadow-xs",
        className,
      )}
    >
      {label ? (
        <span id={labelId} className="self-start text-sm font-medium text-muted-foreground">
          {label}
        </span>
      ) : null}
      <div
        aria-hidden="true"
        className="relative mt-2 w-full overflow-hidden"
        style={{ aspectRatio: `${SIZE} / ${variant === "half" ? CENTER + 26 : SIZE - 6}` }}
      >
        <div className="absolute inset-x-0 top-0 aspect-square">
          <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full overflow-visible">
            {bands.map(({ band, d }) => (
              <path
                key={`${band.label}-${band.from}`}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                className={cn(
                  "transition-opacity duration-300",
                  TONE_STROKE[band.tone ?? "neutral"],
                  band === zone ? "opacity-90" : "opacity-30",
                )}
              />
            ))}
            <path
              d={arcPath(RADIUS, start, start + sweep)}
              fill="none"
              stroke="currentColor"
              strokeWidth={STROKE}
              className="text-surface-3"
            />
          </svg>
          {/* Turned to the dial's start. Each half ring waits outside the right-hand
              clip and turns into it, so the arc fills on `rotate` alone. */}
          <div
            className={cn("absolute inset-0 transition-colors duration-300", TONE_STROKE[tone])}
            style={{ transform: `rotate(${start}deg)` }}
          >
            <HalfRing turn={firstTurn} />
            {hasSecondHalf ? (
              <div className="absolute inset-0 rotate-180">
                <HalfRing turn={secondTurn} />
              </div>
            ) : null}
          </div>
          {/* The needle: a tapered blade, with a notch where it crosses the arc. */}
          <motion.div className="absolute inset-0 text-foreground" style={{ rotate: needleTurn }}>
            <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full">
              <path
                d={`M${CENTER - 2.4} ${CENTER}L${CENTER - 0.8} ${CENTER - RADIUS + 4}L${CENTER + 0.8} ${CENTER - RADIUS + 4}L${CENTER + 2.4} ${CENTER}Z`}
                fill="currentColor"
              />
              <rect
                x={CENTER - 1.25}
                y={CENTER - RADIUS - STROKE / 2 - 2}
                width={2.5}
                height={STROKE + 4}
                rx={1.25}
                className="fill-card"
              />
            </svg>
          </motion.div>
          {showRange
            ? ([
                [start, low],
                [start + sweep, high],
              ] as const).map(([angle, bound], index) => {
                const at = polar(RADIUS, angle);
                return (
                  <span
                    key={index === 0 ? "min" : "max"}
                    className="absolute -translate-x-1/2 font-mono text-[11px] leading-none text-muted-foreground tabular-nums"
                    style={{ left: `${(at.x / SIZE) * 100}%`, top: `${((at.y + STROKE / 2 + 7) / SIZE) * 100}%` }}
                  >
                    {format(bound)}
                  </span>
                );
              })
            : null}
          <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full">
            <circle cx={CENTER} cy={CENTER} r={7} className="fill-foreground" />
            <circle cx={CENTER} cy={CENTER} r={2.5} className="fill-card" />
          </svg>
        </div>
      </div>
      <div
        aria-hidden="true"
        className={cn("flex flex-col items-center", variant === "half" ? "mt-1" : "-mt-14")}
      >
        <span className="inline-flex items-baseline gap-1 font-semibold tracking-tight text-foreground tabular-nums">
          <RollingCounter value={value} format={() => formatted.replaceAll(" ", "\u00a0")} size="lg" />
          {unit ? <span className="text-sm font-medium text-muted-foreground">{unit}</span> : null}
        </span>
        <span className="mt-1.5 flex h-6 items-center">
          {zone ? (
            <motion.span
              key={zone.label}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className={cn(
                "inline-flex h-6 items-center gap-1.5 rounded-full bg-foreground/5 px-2.5 text-xs font-medium whitespace-nowrap",
                TONE_TEXT[zone.tone ?? "neutral"],
              )}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {zone.label}
            </motion.span>
          ) : null}
        </span>
      </div>
    </GaugeRoot>
  );
}
