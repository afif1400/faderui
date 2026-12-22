"use client";

import { bindDrag, type ChangeDetails, createChange, definePrimitive, dragThreshold } from "@ui-sdk/core";
import { decimalsOf, roundTo, stepFromKey } from "@ui-sdk/core/number";
import { createParts } from "@ui-sdk/react/primitive";
import { type ComponentProps, type ReactNode, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { notchSound } from "@/lib/sounds/notch";
import { cn } from "@/lib/utils";

/** Default English labels for ScrubNumber. */
export const scrubNumberMessages = {
  valueText: "{value}",
  valueTextUnit: "{value} {unit}",
  hint: "Drag sideways or use the arrow keys. Hold Shift for larger steps and Alt for finer steps.",
};

/** What a value change felt like: a plain step or a firm stop. */
export type ScrubNumberTick = "notch" | "detent";

type ScrubReason = "drag" | "keyboard" | "input";

type ScrubPrimitiveOptions = {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  smallStep?: number;
  pixelsPerStep?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<ScrubReason>) => void;
  onTick?: (tick: ScrubNumberTick) => void;
  valueText?: (value: number) => string;
};

// Steps the drag and the keys share. `step` is the plain step, `largeStep`
// the Shift step and `smallStep` the Alt step; every value lands on a grid
// counted from `min` (or zero) and stays within the bounds. The grid is the
// smallest of the three steps, normally `smallStep`: on a coarser grid a
// smaller step would round straight back to where it started.
// The derived steps are rounded because 0.7 / 10 is 0.06999999999999999.
function rangeOf(options: ScrubPrimitiveOptions) {
  const step = options.step && options.step > 0 ? options.step : 1;
  const largeStep = options.largeStep && options.largeStep > 0 ? options.largeStep : roundTo(step * 10, decimalsOf(step));
  const smallStep = options.smallStep && options.smallStep > 0 ? options.smallStep : roundTo(step / 10, decimalsOf(step) + 1);
  const grid = Math.min(step, largeStep, smallStep);
  return { step, largeStep, smallStep, grid, min: options.min, max: options.max };
}

function settle(raw: number, options: ScrubPrimitiveOptions) {
  const { grid, min, max } = rangeOf(options);
  const base = min ?? 0;
  // Rounding comes before the bounds, so it can never push a value past them.
  let next = roundTo(
    base + Math.round((raw - base) / grid) * grid,
    Math.max(decimalsOf(grid), decimalsOf(base)),
  );
  if (min !== undefined) next = Math.max(min, next);
  // `max` is a stop of its own even when it sits between two fine steps.
  if (max !== undefined && (raw >= max || next > max)) next = max;
  return next;
}

const scrubNumberPrimitive = definePrimitive({
  name: "scrub-number",
  options: {
    value: "number",
    defaultValue: "number",
    min: "number",
    max: "number",
    step: "number",
    largeStep: "number",
    smallStep: "number",
    pixelsPerStep: "number",
    disabled: "boolean",
    onValueChange: "callback",
    onTick: "callback",
    valueText: "value",
  },
  controlled: ["value", "disabled"],
  state: (options: ScrubPrimitiveOptions) => ({
    value: settle(options.value ?? options.defaultValue ?? options.min ?? 0, options),
    disabled: Boolean(options.disabled),
    dragging: false,
    // True while focus came from a press, so a mouse drag shows no focus ring.
    pressed: false,
  }),
  sync: (options: ScrubPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: settle(options.value, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let stopDrag: (() => void) | undefined;
    context.onDestroy(() => stopDrag?.());

    // New bounds move a value the field holds itself only when it falls
    // outside them. It is silent, like the clamp of a first or controlled value.
    context.onOptions((options) => {
      if (options.value !== undefined) return;
      const { min, max } = rangeOf(options);
      const { value } = context.store.get();
      if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
        context.store.set({ value: settle(value, options) });
      }
    });

    // The one path every change takes, from a drag, a key or an agent. It
    // refuses the same things for all three and reports a tick only for a
    // person's own input, so an agent never plays a sound. It returns the value
    // it asked for.
    const commit = (raw: number, reason: ScrubReason, event?: Event) => {
      const options = context.options();
      if (options.disabled) throw new Error("Scrub number is disabled.");
      if (typeof raw !== "number" || !Number.isFinite(raw)) {
        throw new Error(`Scrub number takes a finite number, not ${String(raw)}.`);
      }
      const previous = context.store.get().value;
      const next = settle(raw, options);
      if (next === previous) return next;
      change("value", next, { reason, event });
      if (reason !== "input") {
        const { largeStep, min, max } = rangeOf(options);
        const atBound = next === min || next === max;
        const crossedLarge = Math.floor(previous / largeStep) !== Math.floor(next / largeStep);
        options.onTick?.(atBound || crossedLarge ? "detent" : "notch");
      }
      return next;
    };

    // An agent's change. The app's change renders at once, so the answer is the
    // value the field shows after it. `false` means the app has not taken it:
    // the agent waits a moment, and the step fails if nothing comes.
    const agentMove = (raw: number) => {
      const before = context.store.get().value;
      const asked = flushSync(() => commit(raw, "input"));
      const after = context.store.get().value;
      return after === before && asked !== before ? false : after;
    };

    const stepFrom = (direction: 1 | -1, size: "step" | "large" | "small") => {
      const range = rangeOf(context.options());
      const amount = size === "large" ? range.largeStep : size === "small" ? range.smallStep : range.step;
      return context.store.get().value + direction * amount;
    };

    return {
      /** Bounds and spoken value for the spinbutton's ARIA. */
      aria: (value: number) => {
        const { min, max, valueText } = context.options();
        return {
          "aria-valuemin": min !== undefined ? String(min) : undefined,
          "aria-valuemax": max !== undefined ? String(max) : undefined,
          "aria-valuetext": valueText ? valueText(value) : undefined,
        };
      },
      /** Sets the value; it must be a bound, or sit between them on the fine grid. */
      setValue: (value: number) => {
        const options = context.options();
        const { min, max, grid } = rangeOf(options);
        if (typeof value === "number" && Number.isFinite(value) && !options.disabled) {
          if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
            throw new Error(`Scrub number takes values from ${min ?? "any"} to ${max ?? "any"}, not ${value}.`);
          }
          if (settle(value, options) !== value) {
            throw new Error(`Scrub number moves in steps of ${grid}; ${value} falls between them.`);
          }
        }
        return agentMove(value);
      },
      /** Moves one plain step up. */
      increment: () => agentMove(stepFrom(1, "step")),
      /** Moves one plain step down. */
      decrement: () => agentMove(stepFrom(-1, "step")),
      /** Focus left: the next focus decides again whether to show the ring. */
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (event: KeyboardEvent) => {
        // A key outside a drag means the keyboard is in use, so the ring is
        // back. Shift and Alt held during a drag are only step modifiers.
        const state = context.store.get();
        if (state.pressed && !state.dragging) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const move = stepFromKey(event);
        if (!move) return;
        const { min, max } = rangeOf(context.options());
        if (move.bound) {
          const bound = move.bound === "min" ? min : max;
          if (bound === undefined) return;
          event.preventDefault();
          commit(bound, "keyboard", event);
          return;
        }
        event.preventDefault();
        commit(stepFrom(move.direction, move.size), "keyboard", event);
      },
      pointerdown: (event: PointerEvent, el: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        context.store.set({ pressed: true });
        el.focus();
        stopDrag?.();
        const startValue = context.store.get().value;
        let travelled = 0;
        stopDrag = bindDrag(el, event, {
          threshold: dragThreshold,
          lock: true,
          cancelOnEscape: true,
          onStart: () => {
            context.store.set({ dragging: true });
          },
          onMove: ({ movementX, event: moveEvent }) => {
            const { pixelsPerStep: travel } = context.options();
            const pixelsPerStep = travel && travel > 0 ? travel : 4;
            travelled += movementX;
            const steps = Math.trunc(travelled / pixelsPerStep);
            if (steps === 0) return;
            travelled -= steps * pixelsPerStep;
            const size = moveEvent.shiftKey ? "large" : moveEvent.altKey ? "small" : "step";
            const direction = steps > 0 ? 1 : -1;
            let next = context.store.get().value;
            const range = rangeOf(context.options());
            const amount = size === "large" ? range.largeStep : size === "small" ? range.smallStep : range.step;
            next += direction * Math.abs(steps) * amount;
            commit(next, "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ dragging: false });
            if (canceled && context.store.get().value !== startValue) {
              commit(startValue, "drag", endEvent);
            }
          },
        });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "spinbutton",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"],
      state: (state) => ({ value: state.value, dragging: state.dragging, disabled: state.disabled }),
      attrs: (state, { api }) => ({
        tabindex: "0",
        "aria-valuenow": String(state.value),
        ...api.aria(state.value),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-dragging": state.dragging ? "" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      on: {
        focusout: (_event, { api }) => api.blur(),
        keydown: (event, { api }) => api.keydown(event as KeyboardEvent),
        pointerdown: (event, { api, el }) => {
          if (el) api.pointerdown(event as PointerEvent, el as HTMLElement);
        },
      },
    }),
  }),
  agent: {
    actions: ["setValue", "increment", "decrement"],
  },
});

const { Root: ScrubRoot } = createParts(scrubNumberPrimitive, { root: "div" });

export type ScrubNumberProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible label that also names the control; pass `aria-label` instead when there is none. */
  label?: ReactNode;
  /** Controlled value. */
  value?: number;
  /** Initial uncontrolled value. Default: min, or 0 */
  defaultValue?: number;
  /** Lowest value; Home jumps here when it is set. `-Infinity` means no lower bound. A change moves a value that falls outside, without calling `onValueChange`. */
  min?: number;
  /** Highest value; End jumps here when it is set. `Infinity` means no upper bound. A change moves a value that falls outside, without calling `onValueChange`. */
  max?: number;
  /** Plain step for arrow keys and each drag notch. Default: 1 */
  step?: number;
  /** Coarse step taken with Shift or Page Up and Page Down. Default: step × 10 */
  largeStep?: number;
  /** Fine step taken with Alt; values land on this grid or on a bound. If `step` or `largeStep` is smaller, that one sets the grid. Default: step ÷ 10 */
  smallStep?: number;
  /** Horizontal pointer travel in CSS pixels for one step while dragging. Default: 4 */
  pixelsPerStep?: number;
  /** Unit shown after the number and read with it, such as "px" or "%". */
  unit?: string;
  /** Disables dragging, keys, and agent changes while keeping focus. Default: false */
  disabled?: boolean;
  /** Play notch ticks while scrubbing and a detent at bounds and coarse marks. Default: false */
  sound?: boolean;
  /** Callback fired with the new value and its change details. */
  onValueChange?: (value: number, details: ChangeDetails<ScrubReason>) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof scrubNumberMessages>;
};

/** Gap between ruler ticks in CSS pixels; one plain step slides the ruler by one gap. */
const TICK_GAP = 6;
/** An open-ended bound, such as `-Infinity`, is the same as no bound. */
const finiteBound = (bound?: number) => (Number.isFinite(bound) ? bound : undefined);

/** Every nth ruler tick is a tall one, so a step is seen as the tall ticks moving. */
const MAJOR_EVERY = 5;
const RULER_PERIOD = TICK_GAP * MAJOR_EVERY;

/**
 * Studio-style drag-to-scrub number field with Shift coarse and Alt fine
 * modifiers, full spinbutton keyboard stepping, live notch and detent ticks,
 * and UI SDK agent actions.
 */
export function ScrubNumber({
  label,
  value,
  defaultValue,
  min: minProp,
  max: maxProp,
  step = 1,
  largeStep,
  smallStep,
  pixelsPerStep = 4,
  unit,
  disabled = false,
  sound = false,
  onValueChange,
  labels,
  className,
  "aria-describedby": describedBy,
  ...props
}: ScrubNumberProps) {
  const t = useMessages("scrub-number", scrubNumberMessages, labels);
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const playNotch = useSound(notchSound, { enabled: sound });
  const playDetent = useSound(detentSound, { enabled: sound });
  const lastNotchRef = useRef(0);
  const min = finiteBound(minProp);
  const max = finiteBound(maxProp);
  const bounded = min !== undefined && max !== undefined && max > min;
  // Every value is already rounded when it is set, so it is shown in full: a
  // bound may have more decimals than the fine step, and a value that landed on
  // one keeps them when the bounds change. Intl takes at most 20 digits in
  // older browsers.
  const format = (num: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: Math.min(20, decimalsOf(num)) }).format(num);

  return (
    <ScrubRoot
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      min={min}
      max={max}
      step={step}
      largeStep={largeStep}
      smallStep={smallStep}
      pixelsPerStep={pixelsPerStep}
      disabled={disabled}
      onValueChange={onValueChange}
      onTick={(tick) => {
        if (!sound) return;
        if (tick === "detent") {
          playDetent();
          return;
        }
        // Fast scrubs fire many notches a frame; one every 28 ms stays crisp.
        const now = performance.now();
        if (now - lastNotchRef.current < 28) return;
        lastNotchRef.current = now;
        playNotch();
      }}
      aria-labelledby={label ? labelId : props["aria-labelledby"]}
      aria-describedby={describedBy ? `${describedBy} ${hintId}` : hintId}
      valueText={(num) =>
        unit ? t("valueTextUnit", { value: format(num), unit }) : t("valueText", { value: format(num) })
      }
      className={cn(
        "group/scrub relative isolate inline-flex h-9 w-full max-w-64 cursor-ew-resize touch-none select-none items-center justify-between gap-3 overflow-hidden rounded-full border border-border bg-card px-4 text-sm shadow-xs",
        "transition-[background-color,border-color] duration-150",
        "hover:border-border-strong data-[dragging]:border-border-strong data-[dragging]:bg-surface-2",
        // The ring is for the keyboard: a press that takes focus shows none,
        // here or from a page-wide focus rule.
        "data-[pressed]:outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
        className,
      )}
    >
      {(state) => {
        const formatted = format(state.value);
        const fraction = bounded ? (state.value - (min as number)) / ((max as number) - (min as number)) : 0;
        // Always between -RULER_PERIOD and 0, for negative values too.
        const rulerTravel = ((state.value / step) * TICK_GAP) % RULER_PERIOD;
        const rulerShift = -((rulerTravel + RULER_PERIOD) % RULER_PERIOD);
        return (
          <>
            {label ? (
              <span id={labelId} aria-hidden="true" className="truncate text-muted-foreground">
                {label}
              </span>
            ) : null}
            <span aria-hidden="true" className="ml-auto inline-flex items-baseline gap-0.5 font-medium text-foreground tabular-nums">
              <span>{formatted}</span>
              {unit ? <span className="text-xs text-muted-foreground">{unit}</span> : null}
            </span>
            {bounded ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 origin-left border-b-2 border-foreground/55 bg-foreground/[0.07] group-data-[dragging]/scrub:border-foreground/80"
                style={{ transform: `scaleX(${fraction})` }}
              />
            ) : (
              // No range to fill, so a ruler slides under the value: short
              // ticks one step apart and a tall tick every fifth.
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 overflow-hidden">
                <span
                  className="absolute inset-y-0 left-0 text-foreground/55 group-data-[dragging]/scrub:text-foreground/90"
                  style={{
                    right: -RULER_PERIOD,
                    backgroundImage: [
                      `repeating-linear-gradient(to right, currentColor 0 1px, transparent 1px ${RULER_PERIOD}px)`,
                      `repeating-linear-gradient(to right, color-mix(in oklab, currentColor 50%, transparent) 0 1px, transparent 1px ${TICK_GAP}px)`,
                    ].join(", "),
                    backgroundSize: "100% 100%, 100% 50%",
                    backgroundPosition: "0 0, 0 100%",
                    backgroundRepeat: "no-repeat",
                    transform: reduced ? undefined : `translateX(${rulerShift}px)`,
                  }}
                />
              </span>
            )}
            <span id={hintId} hidden>
              {t("hint")}
            </span>
          </>
        );
      }}
    </ScrubRoot>
  );
}
