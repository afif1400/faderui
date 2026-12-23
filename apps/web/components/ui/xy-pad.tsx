"use client";

import {
  type AreaReason,
  type AreaValue,
  type ChangeDetails,
  createArea,
  createChange,
  definePrimitive,
} from "@ui-sdk/core";
import { clamp, decimalsOf, roundTo } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { SPRING_GLIDE, SPRING_LAYOUT } from "@/lib/ease";
import { useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for XYPad. */
export const xyPadMessages = {
  x: "X",
  y: "Y",
  roleDescription: "2D slider",
  valueText: "{xLabel} {x}, {yLabel} {y}",
  hint: "Drag on the pad, or use the arrow keys: Left and Right move {xLabel}, Up and Down move {yLabel}. Hold Shift for larger steps.",
  hintSpring: "Drag on the pad, or use the arrow keys: Left and Right move {xLabel}, Up and Down move {yLabel}. Hold Shift for larger steps. The pad returns to its rest point when you let go.",
};

/** One axis of the pad. */
export type XYPadAxis = {
  /** Name of the value along this axis, shown and read aloud. */
  label?: string;
  /** Lowest value, at the left or the bottom. Default: 0 */
  min?: number;
  /** Highest value, at the right or the top. Default: 100 */
  max?: number;
  /** Step every value lands on. Default: 1 */
  step?: number;
  /** Formats a value of this axis for display and screen readers, such as `2.4 kHz`. */
  format?: (value: number) => string;
};

type PadReason = AreaReason | "spring";

type PadOptions = {
  value?: AreaValue;
  defaultValue?: AreaValue;
  xAxis?: XYPadAxis;
  yAxis?: XYPadAxis;
  grid?: number;
  snapToGrid?: boolean;
  springBack?: boolean;
  rest?: AreaValue;
  disabled?: boolean;
  onValueChange?: (value: AreaValue, details: ChangeDetails<PadReason>) => void;
  onValueCommit?: (value: AreaValue) => void;
  onGridTick?: () => void;
  valueText?: (value: AreaValue) => string;
};

function axisOf(axis: XYPadAxis | undefined, options: PadOptions) {
  const min = Number.isFinite(axis?.min) ? (axis?.min as number) : 0;
  const max = Math.max(min, Number.isFinite(axis?.max) ? (axis?.max as number) : 100);
  const lines = options.grid && options.grid > 0 ? Math.round(options.grid) : 0;
  // On a snapping grid, the step is one grid cell.
  const cell = lines > 0 && max > min ? roundTo((max - min) / lines, 10) : 0;
  const step = options.snapToGrid && cell > 0 ? cell : axis?.step && axis.step > 0 ? axis.step : 1;
  return { min, max, step, label: axis?.label };
}

/** A value on an axis's step grid within its bounds; max is a stop of its own. */
function settleAxis(raw: number, axis: { min: number; max: number; step: number }) {
  const value = clamp(raw, axis.min, axis.max);
  if (value === axis.max) return axis.max;
  const steps = Math.round((value - axis.min) / axis.step);
  return clamp(roundTo(axis.min + steps * axis.step, Math.max(decimalsOf(axis.step), decimalsOf(axis.min))), axis.min, axis.max);
}

function settle(value: AreaValue | undefined, options: PadOptions): AreaValue {
  const x = axisOf(options.xAxis, options);
  const y = axisOf(options.yAxis, options);
  const point = value ?? restOf(options);
  return { x: settleAxis(point.x, x), y: settleAxis(point.y, y) };
}

function restOf(options: PadOptions): AreaValue {
  const x = axisOf(options.xAxis, options);
  const y = axisOf(options.yAxis, options);
  const point = options.rest ?? { x: (x.min + x.max) / 2, y: (y.min + y.max) / 2 };
  return { x: settleAxis(point.x, x), y: settleAxis(point.y, y) };
}

const same = (a: AreaValue, b: AreaValue) => a.x === b.x && a.y === b.y;

const xyPadPrimitive = definePrimitive({
  name: "xy-pad",
  options: {
    value: "value",
    defaultValue: "value",
    xAxis: "value",
    yAxis: "value",
    grid: "number",
    snapToGrid: "boolean",
    springBack: "boolean",
    rest: "value",
    disabled: "boolean",
    onValueChange: "callback",
    onValueCommit: "callback",
    onGridTick: "callback",
    valueText: "value",
  },
  controlled: ["value", "disabled"],
  state: (options: PadOptions) => ({
    value: settle(options.value ?? options.defaultValue, options),
    disabled: Boolean(options.disabled),
    dragging: false,
  }),
  sync: (options: PadOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: settle(options.value, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    // The grid ticks once the pad shows the new cell, never for a canceled move.
    let expected: AreaValue | null = null;
    const unsubscribe = context.store.subscribe(() => {
      if (expected && same(context.store.get().value, expected)) {
        expected = null;
        context.options().onGridTick?.();
      }
    });
    context.onDestroy(unsubscribe);

    context.onOptions((options) => {
      if (options.value !== undefined) return;
      const { value } = context.store.get();
      const next = settle(value, options);
      if (!same(next, value)) context.store.set({ value: next });
    });

    const area = createArea(context, {
      value: (state) => state.value,
      set: (value, details) => {
        const options = context.options();
        const previous = context.store.get().value;
        if (details.reason === "drag" || details.reason === "track-press") {
          if (!context.store.get().dragging) context.store.set({ dragging: true });
        }
        expected = options.snapToGrid && details.reason !== "imperative" && !same(previous, value) ? value : null;
        // An app that holds the point renders it here, so a commit right after reads the one the pad shows.
        const accepted = flushSync(() => change("value", value, details));
        if (!accepted) expected = null;
        return accepted;
      },
      x: () => axisOf(context.options().xAxis, context.options()),
      y: () => axisOf(context.options().yAxis, context.options()),
      valueText: (value) => context.options().valueText?.(value) ?? `${value.x}, ${value.y}`,
      disabled: () => Boolean(context.options().disabled),
      onCommit: (_value, details) => {
        const options = context.options();
        if (context.store.get().dragging) context.store.set({ dragging: false });
        // A pad that springs back returns to rest when the pointer lets go;
        // a key press stays where it moved.
        if (options.springBack && details.reason !== "step-key" && !options.disabled) {
          const rest = restOf(options);
          if (!same(context.store.get().value, rest)) {
            flushSync(() => change("value", rest, { reason: "spring" }));
          }
        }
        options.onValueCommit?.(context.store.get().value);
      },
    });

    const guard = () => {
      if (context.options().disabled) throw new Error("The XY pad is disabled.");
    };

    /**
     * An agent's move to a point: refused outside the axes or between steps.
     * The app's change renders at once, so the answer is the point the pad
     * shows after it. `false` means the app has not taken it: the agent waits a
     * moment, and the step fails if nothing comes.
     */
    const agentMove = (next: AreaValue) => {
      guard();
      const options = context.options();
      for (const [name, raw, axis] of [
        ["x", next.x, axisOf(options.xAxis, options)],
        ["y", next.y, axisOf(options.yAxis, options)],
      ] as const) {
        const label = axis.label ?? name;
        if (typeof raw !== "number" || !Number.isFinite(raw)) {
          throw new Error(`${label} takes a finite number, not ${String(raw)}.`);
        }
        if (raw < axis.min || raw > axis.max) throw new Error(`${label} runs from ${axis.min} to ${axis.max}; ${raw} is outside.`);
        if (settleAxis(raw, axis) !== raw) throw new Error(`${label} moves in steps of ${axis.step}; ${raw} falls between them.`);
      }
      const before = context.store.get().value;
      if (same(before, next)) return before;
      if (!flushSync(() => change("value", { x: next.x, y: next.y }, { reason: "imperative" }))) {
        throw new Error(`The app kept the pad at ${before.x}, ${before.y}; the move was canceled.`);
      }
      const after = context.store.get().value;
      return same(after, before) ? false : after;
    };

    return {
      area,
      /** Moves the puck to a point: x, then y. */
      setValue: (x: number, y: number) => {
        const answer = agentMove({ x, y });
        if (answer !== false) return answer;
        // The step's own check of a `setValue` skips a value that is an object, so this one says it in words.
        const { value } = context.store.get();
        return `The app has not moved the pad yet: it is still at ${value.x}, ${value.y}.`;
      },
      /** Moves the puck along x only. */
      setX: (x: number) => agentMove({ x, y: context.store.get().value.y }),
      /** Moves the puck along y only. */
      setY: (y: number) => agentMove({ x: context.store.get().value.x, y }),
      /** Returns the puck to its rest point, the centre unless `rest` says otherwise. */
      center: () => agentMove(restOf(context.options())),
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ value: state.value, disabled: state.disabled, dragging: state.dragging }),
      attrs: (state) => ({
        "data-disabled": state.disabled ? "" : undefined,
        "data-dragging": state.dragging ? "" : undefined,
      }),
    }),
    surface: slot({
      attrs: () => ({ style: "touch-action:none;user-select:none;-webkit-user-select:none" }),
      on: {
        pointerdown: (event, { el, api }) => {
          if (el) api.area.pointerdown(event as PointerEvent, el as HTMLElement);
        },
      },
    }),
    thumb: slot({
      attrs: (state, { api }) => ({ ...api.area.thumbAttrs(state) }),
      on: { keydown: (event, { api }) => api.area.keydown(event as KeyboardEvent) },
    }),
  }),
  agent: {
    actions: ["setValue", "setX", "setY", "center"],
  },
});

export type XYPadProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible label that names the pad; pass `aria-label` instead when there is none. */
  label?: ReactNode;
  /** Controlled point, as `{ x, y }` in each axis's units. */
  value?: AreaValue;
  /** Initial uncontrolled point. Default: the rest point */
  defaultValue?: AreaValue;
  /** The horizontal axis: label, range, step, and format. Default: 0 to 100 in steps of 1 */
  xAxis?: XYPadAxis;
  /** The vertical axis, bottom to top: label, range, step, and format. Default: 0 to 100 in steps of 1 */
  yAxis?: XYPadAxis;
  /** Number of grid cells drawn along each axis; 0 draws none. Default: 4 */
  grid?: number;
  /** Lands every value on a grid line, for the pointer, the keys, and agents. Default: false */
  snapToGrid?: boolean;
  /** Returns the puck to its rest point when the pointer lets go, like a joystick. Default: false */
  springBack?: boolean;
  /** Rest point for `springBack` and the agent's `center`. Default: the centre of both axes */
  rest?: AreaValue;
  /** Disables the pointer, the keys, and agent moves. Default: false */
  disabled?: boolean;
  /** Plays a tick each time the puck lands on a new grid cell while snapping. Default: false */
  sound?: boolean;
  /** Called with each new point and its change details; cancel to refuse it. */
  onValueChange?: (value: AreaValue, details: ChangeDetails<PadReason>) => void;
  /** Called when a press or drag ends, or a key moved the puck, with the point it ended on. */
  onValueCommit?: (value: AreaValue) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof xyPadMessages>;
};

/**
 * Two-axis pad with a puck, a crosshair, optional grid snap, and an optional
 * spring back to rest. One labelled 2D slider for screen readers, with arrow
 * keys for both axes, and agent actions for x and y.
 */
export function XYPad({
  label,
  value,
  defaultValue,
  xAxis,
  yAxis,
  grid = 4,
  snapToGrid = false,
  springBack = false,
  rest,
  disabled = false,
  sound = false,
  onValueChange,
  onValueCommit,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: XYPadProps) {
  const t = useMessages("xy-pad", xyPadMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.8 });
  const lastTick = useRef(0);
  const xLabel = xAxis?.label ?? t("x");
  const yLabel = yAxis?.label ?? t("y");
  const plain = (num: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: Math.min(20, decimalsOf(num)) }).format(num);
  const showX = (num: number) => (xAxis?.format ? xAxis.format(num) : plain(num));
  const showY = (num: number) => (yAxis?.format ? yAxis.format(num) : plain(num));

  const handle = usePrimitive(xyPadPrimitive, {
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    xAxis: { ...xAxis, label: xLabel },
    yAxis: { ...yAxis, label: yLabel },
    grid,
    snapToGrid,
    springBack,
    rest,
    disabled,
    onValueChange,
    onValueCommit,
    onGridTick: () => {
      const now = performance.now();
      if (now - lastTick.current < 30) return;
      lastTick.current = now;
      playTick();
    },
    valueText: (point: AreaValue) => t("valueText", { xLabel, x: showX(point.x), yLabel, y: showY(point.y) }),
  });

  const x = axisOf(xAxis, { grid, snapToGrid });
  const y = axisOf(yAxis, { grid, snapToGrid });
  const fraction = (num: number, axis: { min: number; max: number }) =>
    axis.max > axis.min ? (num - axis.min) / (axis.max - axis.min) : 0.5;
  const named = label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel };

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...named,
      className: cn("group/xy flex w-full max-w-72 flex-col gap-3", disabled && "opacity-45", className),
      children: (state: { value: AreaValue; disabled: boolean; dragging: boolean }) => (
        <>
          {label ? (
            <span id={labelId} className="truncate text-sm font-medium text-foreground/80">
              {label}
            </span>
          ) : null}
          <PadSurface
            fx={fraction(state.value.x, x)}
            fy={fraction(state.value.y, y)}
            dragging={state.dragging}
            reduced={reduced}
            grid={grid}
            named={named}
            hintId={hintId}
            roleDescription={t("roleDescription")}
            xTag={showX(state.value.x)}
            yTag={showY(state.value.y)}
          />
          <div aria-hidden="true" className="grid grid-cols-2 gap-3 text-sm">
            <span className="flex min-w-0 items-baseline justify-between gap-2 rounded-full bg-surface-2 px-3.5 py-1">
              <span className="truncate text-muted-foreground">{xLabel}</span>
              <span className="font-medium tabular-nums text-foreground">{showX(state.value.x)}</span>
            </span>
            <span className="flex min-w-0 items-baseline justify-between gap-2 rounded-full bg-surface-2 px-3.5 py-1">
              <span className="truncate text-muted-foreground">{yLabel}</span>
              <span className="font-medium tabular-nums text-foreground">{showY(state.value.y)}</span>
            </span>
          </div>
          <span id={hintId} hidden>
            {t(springBack ? "hintSpring" : "hint", { xLabel, yLabel })}
          </span>
        </>
      ),
    },
    "div",
  );
}

type PadSurfaceProps = {
  fx: number;
  fy: number;
  dragging: boolean;
  reduced: boolean;
  grid: number;
  named: Record<string, string | undefined>;
  hintId: string;
  roleDescription: string;
  xTag: string;
  yTag: string;
};

/** The pad: grid, crosshair, the puck, and the value tags where the crosshair meets the edges. */
function PadSurface({ fx, fy, dragging, reduced, grid, named, hintId, roleDescription, xTag, yTag }: PadSurfaceProps) {
  // Positions glide on the slider spring for keys, agents, and the spring
  // back; a drag follows the finger exactly, and so does reduced motion.
  const px = useMotionValue(fx);
  const py = useMotionValue(fy);
  useEffect(() => {
    if (reduced || dragging) {
      px.jump(fx);
      py.jump(fy);
      return;
    }
    const spring = { type: "spring" as const, ...SPRING_GLIDE };
    const a = animate(px, fx, spring);
    const b = animate(py, fy, spring);
    return () => {
      a.stop();
      b.stop();
    };
  }, [px, py, fx, fy, reduced, dragging]);
  const layerX = useTransform(px, (f) => `${f * 100}%`);
  const layerY = useTransform(py, (f) => `${(1 - f) * 100}%`);

  const cells = Math.max(0, Math.round(grid));
  const lines = Array.from({ length: Math.max(0, cells - 1) }, (_, i) => ((i + 1) / cells) * 100);

  return usePart(
    xyPadPrimitive,
    "surface",
    {},
    {
      className: cn(
        "group/pad relative aspect-square w-full cursor-crosshair overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        "transition-[border-color] duration-150 hover:border-border-strong group-data-[dragging]/xy:border-border-strong",
        "group-data-[disabled]/xy:cursor-not-allowed group-data-[disabled]/xy:hover:border-border",
      ),
      children: (
        <>
          {/* Grid lines, with the centre lines a touch stronger. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            {lines.map((at) => (
              <span key={`v${at}`} className={cn("absolute inset-y-0 w-px", at === 50 ? "bg-foreground/14" : "bg-foreground/7")} style={{ left: `${at}%` }} />
            ))}
            {lines.map((at) => (
              <span key={`h${at}`} className={cn("absolute inset-x-0 h-px", at === 50 ? "bg-foreground/14" : "bg-foreground/7")} style={{ top: `${at}%` }} />
            ))}
          </span>
          {/* Crosshair: a full-height line that slides across and a full-width one that slides up and down. */}
          <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: layerX }}>
            <span className="absolute inset-y-0 left-0 w-px bg-foreground/35" />
            <span
              className={cn(
                "absolute rounded-full",
                // Near the right edge the tag sits on the line's left, so it stays on the pad;
                // near the bottom it moves to the top so the other line never crosses it.
                fx > 0.7 ? "right-full mr-1.5" : "left-1.5",
                fy < 0.12 ? "top-1.5" : "bottom-1.5",
              )}
              data-x-tag=""
            >
              <span className="block whitespace-nowrap rounded-full bg-background/80 px-1.5 font-mono text-[10px] leading-4 tabular-nums text-foreground/80 backdrop-blur-sm">
                {xTag}
              </span>
            </span>
          </motion.span>
          <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ y: layerY }}>
            <span className="absolute inset-x-0 top-0 h-px bg-foreground/35" />
            <span
              className={cn(
                "absolute rounded-full",
                // Near the bottom the tag sits above the line; near the left edge it moves right.
                fy < 0.3 ? "bottom-full mb-1.5" : "top-1.5",
                fx < 0.12 ? "right-1.5" : "left-1.5",
              )}
              data-y-tag=""
            >
              <span className="block whitespace-nowrap rounded-full bg-background/80 px-1.5 font-mono text-[10px] leading-4 tabular-nums text-foreground/80 backdrop-blur-sm">
                {yTag}
              </span>
            </span>
          </motion.span>
          {/* The puck rides a pad-sized layer moved by transform, so it never animates layout. */}
          <motion.span className="pointer-events-none absolute inset-0" style={{ x: layerX, y: layerY }}>
            <PadThumb named={named} hintId={hintId} roleDescription={roleDescription} dragging={dragging} reduced={reduced} />
          </motion.span>
        </>
      ),
    },
    "div",
  );
}

function PadThumb({
  named,
  hintId,
  roleDescription,
  dragging,
  reduced,
}: {
  named: Record<string, string | undefined>;
  hintId: string;
  roleDescription: string;
  dragging: boolean;
  reduced: boolean;
}) {
  return usePart(
    xyPadPrimitive,
    "thumb",
    {},
    {
      ...named,
      "aria-roledescription": roleDescription,
      "aria-describedby": hintId,
      className: cn(
        "pointer-events-auto absolute top-0 left-0 -mt-3 -ml-3 grid size-6 place-items-center rounded-full outline-none",
        "focus-visible:[&>span]:outline-2 focus-visible:[&>span]:outline-offset-2 focus-visible:[&>span]:outline-ring",
      ),
      children: (
        <motion.span
          aria-hidden="true"
          className="block size-4 rounded-full border-2 border-background bg-fader-accent shadow-md ring-1 ring-foreground/20"
          animate={{ scale: dragging && !reduced ? 1.35 : 1 }}
          transition={SPRING_LAYOUT}
        />
      ),
    },
    "span",
  );
}
