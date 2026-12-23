"use client";

import {
  bindDrag,
  type ChangeDetails,
  type CommitDetails,
  createChange,
  createCommit,
  definePrimitive,
  dragThreshold,
} from "@ui-sdk/core";
import { clamp, decimalsOf, parseNumber, roundTo, scrubTo, stepBy, stepFromKey } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { SPRING_GLIDE } from "@/lib/ease";
import { useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { notchSound } from "@/lib/sounds/notch";
import { cn } from "@/lib/utils";

/** Default English labels for Knob. */
export const knobMessages = {
  valueText: "{value}",
  valueTextUnit: "{value} {unit}",
  hintVertical:
    "Drag up or down to turn. Hold Shift for fine control. Arrow keys step, Page Up and Page Down take large steps, Home and End go to the ends. Double-click to reset.",
  hintCircular:
    "Drag around the dial to turn. Hold Shift for fine control. Arrow keys step, Page Up and Page Down take large steps, Home and End go to the ends. Double-click to reset.",
  editValue: "value",
};

/** How a pointer turns the knob. */
export type KnobGesture = "vertical" | "circular";

/** The knob's diameter on the control scale. */
export type KnobSize = "sm" | "md" | "lg";

/** What a value change felt like: a plain step or a firm stop at a detent or an end. */
export type KnobTick = "notch" | "detent";

type KnobReason = "drag" | "keyboard" | "wheel" | "reset" | "input" | "imperative";

type KnobOptions = {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  detents?: readonly number[];
  resetValue?: number;
  gesture?: string;
  travel?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<KnobReason>) => void;
  onValueCommit?: (value: number, details: CommitDetails) => void;
  onTick?: (tick: KnobTick) => void;
  valueText?: (value: number) => string;
};

/** The range every change shares; a max at or below min leaves one value. */
function rangeOf(options: KnobOptions) {
  const min = Number.isFinite(options.min) ? (options.min as number) : 0;
  const rawMax = Number.isFinite(options.max) ? (options.max as number) : 100;
  const max = Math.max(min, rawMax);
  const step = options.step && options.step > 0 ? options.step : 1;
  const largeStep = options.largeStep && options.largeStep > 0 ? options.largeStep : roundTo(step * 10, decimalsOf(step));
  const span = max - min;
  const points = (options.detents ?? []).filter((point) => Number.isFinite(point) && point >= min && point <= max);
  // A detent holds the knob for 2.5% of the range on either side, so it is
  // felt while turning and left with a deliberate move.
  const snap = points.length ? { points, threshold: span * 0.025 } : undefined;
  return { min, max, step, largeStep, span, points, snap };
}

/** A value on the step grid inside the range, without the detents' pull. */
const settle = (raw: number, options: KnobOptions) => {
  const { min, max, step } = rangeOf(options);
  return scrubTo(clamp(raw, min, max), { min, max, step }, { snap: false }).value;
};

const resetOf = (options: KnobOptions) =>
  settle(options.resetValue ?? options.defaultValue ?? rangeOf(options).min, options);

const knobPrimitive = definePrimitive({
  name: "knob",
  options: {
    value: "number",
    defaultValue: "number",
    min: "number",
    max: "number",
    step: "number",
    largeStep: "number",
    detents: "value",
    resetValue: "number",
    gesture: "string",
    travel: "number",
    disabled: "boolean",
    onValueChange: "callback",
    onValueCommit: "callback",
    onTick: "callback",
    valueText: "value",
  },
  // An agent reads where the knob stands and the range it turns through.
  controlled: ["value", "min", "max", "disabled"],
  commits: ["value"],
  state: (options: KnobOptions) => ({
    value: settle(options.value ?? options.defaultValue ?? rangeOf(options).min, options),
    min: rangeOf(options).min,
    max: rangeOf(options).max,
    disabled: Boolean(options.disabled),
    dragging: false,
    // True while focus came from a press, so a mouse turn shows no focus ring.
    pressed: false,
  }),
  sync: (options: KnobOptions) => ({
    min: rangeOf(options).min,
    max: rangeOf(options).max,
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: settle(options.value, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const commitValue = createCommit(context);
    let stopDrag: (() => void) | undefined;
    let lastTap = { at: -Infinity, x: 0, y: 0 };
    // The value a person's last change asked for, and how it should feel. The
    // tick plays when the knob really shows that value, so a change the app
    // cancels or never passes back stays silent.
    let expected: { value: number; tick: KnobTick } | null = null;
    const unsubscribe = context.store.subscribe(() => {
      if (expected && context.store.get().value === expected.value) {
        const { tick } = expected;
        expected = null;
        context.options().onTick?.(tick);
      }
    });
    context.onDestroy(() => {
      stopDrag?.();
      unsubscribe();
    });

    // A value that moved outside new bounds comes back inside, silently, like
    // a first or a controlled value.
    context.onOptions((options) => {
      if (options.value !== undefined) return;
      const { value } = context.store.get();
      const next = settle(value, options);
      if (next !== value) context.store.set({ value: next });
    });

    const tickFor = (previous: number, next: number) => {
      const { min, max, points, largeStep } = rangeOf(context.options());
      if (next === min || next === max || points.includes(next)) return "detent";
      // Crossing a detent without stopping on it still clicks.
      if (points.some((point) => (previous - point) * (next - point) < 0)) return "detent";
      return Math.floor(previous / largeStep) !== Math.floor(next / largeStep) ? "detent" : "notch";
    };

    /** The one path every change takes; it says whether the knob was asked to move. */
    const commit = (next: number, reason: KnobReason, event?: Event) => {
      const previous = context.store.get().value;
      if (next === previous) return false;
      const person = reason !== "imperative";
      expected = person ? { value: next, tick: tickFor(previous, next) } : null;
      // An app that holds the value renders it here, so every commit reads the one the knob shows.
      const accepted = flushSync(() => change("value", next, { reason, event }));
      if (!accepted) expected = null;
      // A drag commits once on release; every other change is its own commit.
      if (accepted && reason !== "drag") commitValue("value", context.store.get().value, { reason, event });
      return accepted;
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("The knob is disabled.");
    };

    /**
     * An agent's move, refused with a reason when it cannot happen. The app's
     * change renders at once, so the answer is the value the knob shows after
     * it. `false` means the app has not taken it: the agent waits a moment,
     * and the step fails if nothing comes.
     */
    const agentMove = (next: number) => {
      guard();
      const before = context.store.get().value;
      if (next === before) return before;
      if (!commit(next, "imperative")) {
        throw new Error(`The app kept the knob at ${before}; the change to ${next} was canceled.`);
      }
      const after = context.store.get().value;
      return after === before ? false : after;
    };

    const stepped = (direction: 1 | -1, size: "step" | "large" | "small") => {
      const { min, max, step, largeStep, snap } = rangeOf(context.options());
      return stepBy(context.store.get().value, { direction, size }, { min, max, step, largeStep, smallStep: step, snap });
    };

    return {
      /** Turns the knob to a value inside its range and on its step grid. */
      setValue: (value: number) => {
        guard();
        const options = context.options();
        const { min, max, step } = rangeOf(options);
        if (typeof value !== "number" || !Number.isFinite(value)) {
          throw new Error(`The knob takes a finite number, not ${String(value)}.`);
        }
        if (value < min || value > max) {
          throw new Error(`The knob turns from ${min} to ${max}; ${value} is outside.`);
        }
        if (settle(value, options) !== value) {
          throw new Error(`The knob moves in steps of ${step}; ${value} falls between them.`);
        }
        return agentMove(value);
      },
      /** Turns one step up. */
      increment: () => {
        guard();
        return agentMove(stepped(1, "step"));
      },
      /** Turns one step down. */
      decrement: () => {
        guard();
        return agentMove(stepped(-1, "step"));
      },
      /** Turns back to the reset value. */
      reset: () => {
        guard();
        const answer = agentMove(resetOf(context.options()));
        // A `reset` passes even when it answers `false`, so this one says it in words.
        return answer === false ? `The app has not reset the knob yet: it is still at ${context.store.get().value}.` : answer;
      },
      /** A typed value, clamped into the range and put on the grid. Returns the value shown after. */
      type: (raw: number, event?: Event) => {
        if (context.options().disabled) return context.store.get().value;
        commit(settle(raw, context.options()), "input", event);
        return context.store.get().value;
      },
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (event: KeyboardEvent) => {
        const state = context.store.get();
        if (state.pressed && !state.dragging) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const move = stepFromKey(event);
        if (!move) return;
        event.preventDefault();
        const { min, max } = rangeOf(context.options());
        const next = move.bound ? (move.bound === "min" ? min : max) : stepped(move.direction, move.size);
        commit(next, "keyboard", event);
      },
      wheel: (event: WheelEvent, el: HTMLElement, carry: { delta: number }) => {
        // The wheel turns the knob only while it has focus, so a page that
        // scrolls past a desk of knobs never turns one by accident.
        if (context.options().disabled || el.ownerDocument.activeElement !== el) return;
        event.preventDefault();
        const pixels = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
        carry.delta += pixels;
        // One notch of a mouse wheel is about 100 px; a trackpad adds up small ones.
        const per = event.shiftKey ? 200 : 40;
        const steps = Math.trunc(carry.delta / per);
        if (steps === 0) return;
        carry.delta -= steps * per;
        const { min, max, step, snap } = rangeOf(context.options());
        let next = context.store.get().value;
        for (let i = 0; i < Math.abs(steps); i++) {
          next = stepBy(next, { direction: steps < 0 ? 1 : -1, size: "step" }, { min, max, step, snap });
        }
        commit(next, "wheel", event);
      },
      pointerdown: (event: PointerEvent, el: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        context.store.set({ pressed: true });
        el.focus({ preventScroll: true });
        stopDrag?.();

        // A second press soon after a tap, near it, resets.
        const now = event.timeStamp;
        if (now - lastTap.at < 320 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 16) {
          lastTap = { at: -Infinity, x: 0, y: 0 };
          commit(resetOf(context.options()), "reset", event);
          return;
        }

        const options = context.options();
        const startValue = context.store.get().value;
        const box = el.getBoundingClientRect();
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        const angleAt = (x: number, y: number) => (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
        let raw = startValue;
        let lastAngle = angleAt(event.clientX, event.clientY);
        let moved = false;
        const circular = options.gesture === "circular";

        stopDrag = bindDrag(el, event, {
          threshold: dragThreshold,
          // A circle needs the pointer's real position; a vertical turn can
          // keep going past the edge of the screen.
          lock: !circular,
          cancelOnEscape: true,
          onStart: () => {
            moved = true;
            context.store.set({ dragging: true });
          },
          onMove: ({ x, y, movementY, event: moveEvent }) => {
            const current = context.options();
            const { min, max, step, span, snap } = rangeOf(current);
            const fine = moveEvent.shiftKey ? 0.1 : 1;
            if (circular) {
              // Too close to the centre the angle jumps about, so it waits.
              if (Math.hypot(x - cx, y - cy) < 6) return;
              const angle = angleAt(x, y);
              let turn = angle - lastAngle;
              if (turn > 180) turn -= 360;
              if (turn < -180) turn += 360;
              lastAngle = angle;
              raw += (turn / SWEEP) * span * fine;
            } else {
              const travel = current.travel && current.travel > 0 ? current.travel : 200;
              raw -= (movementY / travel) * span * fine;
            }
            // Turning past an end and back moves at once, with no dead zone.
            raw = clamp(raw, min, max);
            const next = scrubTo(raw, { min, max, step, snap }).value;
            commit(next, "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ dragging: false });
            if (!moved) {
              lastTap = { at: endEvent.timeStamp, x: endEvent.clientX, y: endEvent.clientY };
              return;
            }
            // Escape puts the knob back; a pointer the browser took keeps the value.
            if (canceled && endEvent.type !== "pointercancel") {
              commit(startValue, "drag", endEvent);
            }
            commitValue("value", context.store.get().value, { reason: "drag", event: endEvent });
          },
        });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({
        value: state.value,
        min: state.min,
        max: state.max,
        disabled: state.disabled,
        dragging: state.dragging,
      }),
    }),
    dial: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"],
      state: (state) => ({ value: state.value, dragging: state.dragging, disabled: state.disabled }),
      attrs: (state) => ({
        tabindex: "0",
        "aria-valuenow": String(state.value),
        "aria-valuemin": String(state.min),
        "aria-valuemax": String(state.max),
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
      bind: (el, part) => {
        const carry = { delta: 0 };
        const onWheel = (event: WheelEvent) => part.api.wheel(event, el, carry);
        el.addEventListener("wheel", onWheel, { passive: false });
        return () => el.removeEventListener("wheel", onWheel);
      },
    }),
  }),
  agent: {
    actions: ["setValue", "increment", "decrement", "reset"],
  },
});

/** Degrees the knob turns from its lowest to its highest value. */
const SWEEP = 270;
const START_ANGLE = -SWEEP / 2;

/**
 * Face diameter per size, the height of a control on the same scale, so a knob
 * sits level with the buttons beside it. The value ring draws outside it.
 */
const FACE: Record<KnobSize, number> = { sm: 32, md: 36, lg: 44 };
const RING_GAP = 4;
const RING_STROKE = 3;

/** A point on a circle, with 0 degrees at the top and angles turning clockwise. */
function polar(c: number, r: number, degrees: number) {
  const rad = (degrees * Math.PI) / 180;
  return { x: c + r * Math.sin(rad), y: c - r * Math.cos(rad) };
}

function arcPath(c: number, r: number, from: number, to: number) {
  const [a, b] = from <= to ? [from, to] : [to, from];
  if (b - a < 0.01) return "";
  const start = polar(c, r, a);
  const end = polar(c, r, b);
  return `M${start.x.toFixed(2)} ${start.y.toFixed(2)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export type KnobProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible label that names the knob; pass `aria-label` instead when there is none. */
  label?: ReactNode;
  /** Controlled value. */
  value?: number;
  /** Initial uncontrolled value. Default: min */
  defaultValue?: number;
  /** Lowest value. Default: 0 */
  min?: number;
  /** Highest value; one at or below `min` leaves the knob a single value. Default: 100 */
  max?: number;
  /** Step for the arrow keys, the wheel, and the grid every value lands on. Default: 1 */
  step?: number;
  /** Step for Page Up and Page Down. Default: step × 10 */
  largeStep?: number;
  /** Values the knob clicks into and holds for a moment while turning, such as 0 dB or the centre. */
  detents?: readonly number[];
  /** Value a double-click or double-tap returns to. Default: defaultValue, or min */
  resetValue?: number;
  /** How a pointer turns the knob: drag up and down, or around the dial. Default: "vertical" */
  gesture?: KnobGesture;
  /** Pixels of vertical drag that turn the knob through its whole range; Shift makes it ten times finer. Default: 200 */
  travel?: number;
  /** Draws the value ring from the middle of the range, for pan, balance, or a boost and cut. Default: false */
  bipolar?: boolean;
  /** Face diameter on the control scale: 32, 36, or 44 px. Default: "md" */
  size?: KnobSize;
  /** Unit shown after the value and read with it, such as "dB" or "%". */
  unit?: string;
  /** Formats the value shown under the knob and read by screen readers, such as `L 30` for a pan. */
  formatValue?: (value: number) => string;
  /** Shows a field under the knob where a value can be typed. Default: true */
  editable?: boolean;
  /** Disables turning, typing, and agent changes while keeping focus. Default: false */
  disabled?: boolean;
  /** Plays a notch for each step and a detent at detents and the ends, for a person's own turn. Default: false */
  sound?: boolean;
  /** Called with each new value and its change details; cancel to refuse it. */
  onValueChange?: (value: number, details: ChangeDetails<KnobReason>) => void;
  /** Called once when a turn ends, and after each key, wheel step, reset, or typed value. */
  onValueCommit?: (value: number, details: CommitDetails) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof knobMessages>;
};

/**
 * Studio rotary knob with vertical or circular drag, Shift for fine control,
 * the wheel while focused, double-click reset, detents that click, a value
 * ring that can start from the centre, a typed value, and agent actions.
 */
export function Knob({
  label,
  value,
  defaultValue,
  min: minProp = 0,
  max: maxProp = 100,
  step = 1,
  largeStep,
  detents,
  resetValue,
  gesture = "vertical",
  travel = 200,
  bipolar = false,
  size = "md",
  unit,
  formatValue,
  editable = true,
  disabled = false,
  sound = false,
  onValueChange,
  onValueCommit,
  labels,
  className,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  ...props
}: KnobProps) {
  const t = useMessages("knob", knobMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const editId = useId();
  const playNotch = useSound(notchSound, { enabled: sound });
  const playDetent = useSound(detentSound, { enabled: sound });
  const lastNotchRef = useRef(0);

  const plain = (num: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: Math.min(20, decimalsOf(num)) }).format(num);
  const format = (num: number) => (formatValue ? formatValue(num) : plain(num));
  const spoken = (num: number) =>
    unit && !formatValue ? t("valueTextUnit", { value: format(num), unit }) : t("valueText", { value: format(num) });

  const handle = usePrimitive(knobPrimitive, {
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    min: minProp,
    max: maxProp,
    step,
    largeStep,
    detents,
    resetValue,
    gesture,
    travel,
    disabled,
    onValueChange,
    onValueCommit,
    valueText: spoken,
    onTick: (tick: KnobTick) => {
      if (!sound) return;
      if (tick === "detent") {
        playDetent();
        return;
      }
      // A fast turn crosses many steps a frame; one notch every 28 ms stays crisp.
      const now = performance.now();
      if (now - lastNotchRef.current < 28) return;
      lastNotchRef.current = now;
      playNotch();
    },
  });

  const named = label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel };

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...named,
      className: cn("inline-flex w-max flex-col items-center gap-2", disabled && "opacity-45", className),
      children: (state: { value: number; min: number; max: number; disabled: boolean; dragging: boolean }) => (
        <>
          {label ? (
            <span id={labelId} className="max-w-32 truncate text-sm font-medium text-foreground/80">
              {label}
            </span>
          ) : null}
          <KnobDial
            handleValue={state.value}
            min={state.min}
            max={state.max}
            dragging={state.dragging}
            bipolar={bipolar}
            detents={detents}
            size={size}
            reduced={reduced}
            spoken={spoken(state.value)}
            named={named}
            describedBy={describedBy ? `${describedBy} ${hintId}` : hintId}
          />
          {editable ? (
            <KnobField
              value={state.value}
              disabled={state.disabled}
              shown={format(state.value) + (unit && !formatValue ? ` ${unit}` : "")}
              editText={(num) => plain(num) + (unit && !formatValue ? ` ${unit}` : "")}
              locale={locale}
              labelledBy={label ? `${labelId} ${editId}` : undefined}
              fallbackLabel={label ? undefined : `${ariaLabel ?? ""} ${t("editValue")}`.trim()}
              onType={(raw, event) => handle.api.type(raw, event)}
            />
          ) : (
            <span aria-hidden="true" className="text-sm font-medium tabular-nums text-foreground">
              {format(state.value)}
              {unit && !formatValue ? <span className="ml-0.5 text-xs text-muted-foreground">{unit}</span> : null}
            </span>
          )}
          <span id={editId} hidden>
            {t("editValue")}
          </span>
          <span id={hintId} hidden>
            {gesture === "circular" ? t("hintCircular") : t("hintVertical")}
          </span>
        </>
      ),
    },
    "div",
  );
}

type KnobDialProps = {
  handleValue: number;
  min: number;
  max: number;
  dragging: boolean;
  bipolar: boolean;
  detents?: readonly number[];
  size: KnobSize;
  reduced: boolean;
  spoken: string;
  named: Record<string, string | undefined>;
  describedBy: string;
};

/** The turning face and its value ring, together the slider people focus and drag. */
function KnobDial({
  handleValue,
  min,
  max,
  dragging,
  bipolar,
  detents,
  size,
  reduced,
  spoken,
  named,
  describedBy,
}: KnobDialProps) {
  const face = FACE[size];
  const ringR = face / 2 + RING_GAP + RING_STROKE / 2;
  const box = face + (RING_GAP + RING_STROKE) * 2;
  const c = box / 2;
  const span = max - min;
  const angleOf = (num: number) => START_ANGLE + (span > 0 ? (num - min) / span : 0) * SWEEP;
  const target = angleOf(handleValue);
  const origin = bipolar ? angleOf(min + span / 2) : START_ANGLE;

  // The face glides to each new angle on the slider spring, so a key or an
  // agent turns it as smoothly as a hand; under reduced motion it jumps.
  const angle = useMotionValue(target);
  useEffect(() => {
    if (reduced || dragging) {
      angle.jump(target);
      return;
    }
    const controls = animate(angle, target, { type: "spring", ...SPRING_GLIDE });
    return () => controls.stop();
  }, [angle, target, reduced, dragging]);
  const valueArc = useTransform(angle, (deg) => arcPath(c, ringR, origin, deg));
  const head = useTransform(angle, (deg) => polar(c, ringR, deg));
  const headX = useTransform(head, (point) => point.x);
  const headY = useTransform(head, (point) => point.y);
  const turn = useTransform(angle, (deg) => `rotate(${deg}deg)`);

  const marks = (detents ?? []).filter((point) => point >= min && point <= max);

  // The whole dial, ring included, is the slider: a bigger target for a
  // finger, and room to start a circular turn on the ring itself.
  return usePart(
    knobPrimitive,
    "dial",
    {},
    {
      ...named,
      "aria-valuetext": spoken,
      "aria-describedby": describedBy,
      className: cn(
        "group/knob relative isolate grid cursor-grab touch-none select-none place-items-center rounded-full",
        "data-[dragging]:cursor-grabbing data-[disabled]:cursor-not-allowed",
        "data-[pressed]:outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
      ),
      style: { width: box, height: box },
      children: (
        <>
          <svg aria-hidden="true" width={box} height={box} viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 overflow-visible">
            <path
              d={arcPath(c, ringR, START_ANGLE, START_ANGLE + SWEEP)}
              fill="none"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              className="stroke-surface-3"
            />
            <motion.path d={valueArc} fill="none" strokeWidth={RING_STROKE} strokeLinecap="round" className="stroke-fader-accent" />
            {marks.map((point) => {
              const at = polar(c, ringR + RING_STROKE + 1.5, angleOf(point));
              return (
                <circle
                  key={point}
                  cx={at.x}
                  cy={at.y}
                  r={1.25}
                  data-detent=""
                  data-on={handleValue === point ? "" : undefined}
                  className={cn(
                    "transition-[fill,opacity] duration-150",
                    handleValue === point ? "fill-foreground" : "fill-foreground/35",
                  )}
                />
              );
            })}
            {/* The ring's head: a small bead that rides the value. */}
            <motion.circle cx={headX} cy={headY} r={RING_STROKE / 2 + 1} className="fill-fader-accent" />
          </svg>
          <span
            aria-hidden="true"
            className={cn(
              "relative rounded-full border border-border bg-card shadow-sm",
              "transition-[scale,border-color] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "group-hover/knob:border-border-strong group-data-[dragging]/knob:border-border-strong",
              !reduced && "group-data-[dragging]/knob:scale-[0.96]",
            )}
            style={{ width: face, height: face }}
          >
            {/* A soft top light that stays put while the face turns, so it reads as raised. */}
            <span className="absolute inset-[3px] rounded-full bg-linear-to-b from-foreground/[0.07] to-transparent" />
            {/* The knurled grip turns with the value, so even a fine step is seen as the grip moving under the finger. */}
            <motion.span className="absolute inset-0 rounded-full" style={{ transform: turn }}>
              <span
                className="absolute inset-0 rounded-full text-foreground/18"
                style={{
                  backgroundImage: "repeating-conic-gradient(currentColor 0deg 2deg, transparent 2deg 9deg)",
                  mask: "radial-gradient(circle closest-side, transparent calc(100% - 4px), #000 calc(100% - 3.5px))",
                  WebkitMask: "radial-gradient(circle closest-side, transparent calc(100% - 4px), #000 calc(100% - 3.5px))",
                }}
              />
              {/* The pointer line. */}
              <span className="absolute top-[14%] left-1/2 h-[30%] w-[2px] -translate-x-1/2 rounded-full bg-foreground" />
            </motion.span>
          </span>
        </>
      ),
    },
    "div",
  );
}

type KnobFieldProps = {
  value: number;
  disabled: boolean;
  shown: string;
  /** The value as a number to edit; formatted text such as `L 30` cannot be read back. */
  editText: (value: number) => string;
  locale?: string;
  labelledBy?: string;
  fallbackLabel?: string;
  onType: (raw: number, event: Event) => number;
};

/**
 * The value under the knob, as a field: type a number and press Enter, or
 * leave the field, to set it. Escape puts the shown value back.
 */
function KnobField({ value, disabled, shown, editText, locale, labelledBy, fallbackLabel, onType }: KnobFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  // The text the edit began from: leaving it as it was changes nothing.
  const startText = useRef("");

  const begin = (num: number) => {
    startText.current = editText(num);
    setDraft(startText.current);
  };

  /** Sets the typed value and returns the one the knob shows after. */
  const apply = (event: Event) => {
    if (draft === null || draft === startText.current) return value;
    const parsed = parseNumber(draft.trim(), locale) ?? parseNumber(draft.replace(/[^\d.,\-−]/g, ""), locale);
    // Text that is not a number changes nothing; the field shows the value again.
    return parsed === null || parsed === value ? value : onType(parsed, event);
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      disabled={disabled}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : fallbackLabel}
      value={draft ?? shown}
      onFocus={(event) => {
        begin(value);
        event.currentTarget.select();
      }}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={(event) => {
        apply(event.nativeEvent);
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          begin(apply(event.nativeEvent));
        } else if (event.key === "Escape" && draft !== null && draft !== startText.current) {
          event.preventDefault();
          begin(value);
        }
      }}
      className={cn(
        "h-7 w-20 rounded-full bg-transparent px-2 text-center text-sm pointer-coarse:text-base font-medium tabular-nums text-foreground",
        "transition-[background-color] duration-150 hover:bg-surface-2 focus:bg-surface-2",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:cursor-not-allowed disabled:hover:bg-transparent",
      )}
    />
  );
}
