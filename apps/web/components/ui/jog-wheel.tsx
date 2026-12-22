"use client";

import { bindDrag, type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { clamp, stepFromKey } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { animate, cancelFrame, frame, frameData, type MotionValue, motion, useMotionValue, useTransform } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { SPRING_GLIDE } from "@/lib/ease";
import { useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { notchSound } from "@/lib/sounds/notch";
import { cn } from "@/lib/utils";

/** Default English labels for JogWheel. */
export const jogWheelMessages = {
  wheel: "Jog",
  shuttle: "Shuttle",
  valueText: "{value}",
  shuttleStopped: "Stopped",
  shuttleForward: "Forward {speed}×",
  shuttleReverse: "Reverse {speed}×",
  hint: "Turn the wheel to step; fling it and it keeps spinning until you touch it. Arrow keys step by one, Page Up and Page Down by {large}. The wheel never ends.",
  shuttleHint: "Turn the outer ring for a speed; it springs back to stop when you let go. Arrow keys change the speed, Escape stops.",
};

type JogReason = "drag" | "coast" | "keyboard" | "wheel" | "release" | "imperative";

type JogOptions = {
  value?: number;
  defaultValue?: number;
  shuttle?: number;
  defaultShuttle?: number;
  detents?: number;
  largeStep?: number;
  shuttleSpeeds?: readonly number[];
  coast?: boolean;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<JogReason>) => void;
  onShuttleChange?: (level: number, details: ChangeDetails<JogReason>) => void;
  onStep?: (steps: number, details: { reason: JogReason }) => void;
  onTick?: (steps: number) => void;
  onShuttleTick?: () => void;
  onAngle?: (degrees: number) => void;
  onShuttleAngle?: (degrees: number, release: boolean) => void;
  onCoast?: (coasting: boolean) => void;
};

/** Degrees the shuttle ring turns to its last speed either way. */
const SHUTTLE_SWEEP = 60;
/** Degrees a second below which a released wheel stops instead of coasting. */
const FLING = 220;
/** Share of the release speed, in degrees a second, that a coast travels in all. */
const COAST_POWER = 0.55;
/** Milliseconds in which a coast's remaining travel shrinks by a factor of e. */
const COAST_TIME = 520;

const detentsOf = (options: Pick<JogOptions, "detents">) =>
  Number.isFinite(options.detents) ? Math.max(4, Math.round(options.detents as number)) : 32;
const largeOf = (options: JogOptions) =>
  Number.isFinite(options.largeStep) && (options.largeStep as number) >= 1 ? Math.round(options.largeStep as number) : 10;
const speedsOf = (options: JogOptions) => (options.shuttleSpeeds ?? [0.5, 1, 2, 4, 8]).filter((speed) => Number.isFinite(speed) && speed > 0);
const whole = (raw: number | undefined) => (Number.isFinite(raw) ? Math.round(raw as number) : 0);
const levelOf = (raw: number | undefined, options: JogOptions) => {
  const levels = speedsOf(options).length;
  return clamp(whole(raw), -levels, levels);
};
const speedAt = (level: number, options: JogOptions) => (level === 0 ? 0 : Math.sign(level) * (speedsOf(options)[Math.abs(level) - 1] ?? 0));

const jogPrimitive = definePrimitive({
  name: "jog-wheel",
  options: {
    value: "number",
    defaultValue: "number",
    shuttle: "number",
    defaultShuttle: "number",
    detents: "number",
    largeStep: "number",
    shuttleSpeeds: "value",
    coast: "boolean",
    disabled: "boolean",
    onValueChange: "callback",
    onShuttleChange: "callback",
    onStep: "callback",
    onTick: "callback",
    onShuttleTick: "callback",
    onAngle: "callback",
    onShuttleAngle: "callback",
    onCoast: "callback",
  },
  // What an agent reads: the position in steps, which has no ends, and the
  // shuttle's level and the speed it asks for.
  controlled: ["value", "shuttle", "speed", "disabled"],
  state: (options: JogOptions) => ({
    value: whole(options.value ?? options.defaultValue),
    shuttle: levelOf(options.shuttle ?? options.defaultShuttle, options),
    speed: speedAt(levelOf(options.shuttle ?? options.defaultShuttle, options), options),
    levels: speedsOf(options).length,
    disabled: Boolean(options.disabled),
    turning: false,
    coasting: false,
    holding: false,
    pressed: false,
  }),
  sync: (options: JogOptions) => {
    const shuttle = options.shuttle !== undefined ? levelOf(options.shuttle, options) : undefined;
    return {
      disabled: Boolean(options.disabled),
      levels: speedsOf(options).length,
      ...(options.value !== undefined ? { value: whole(options.value) } : {}),
      ...(shuttle !== undefined ? { shuttle, speed: speedAt(shuttle, options) } : {}),
    };
  },
  api: (context) => {
    const change = createChange(context);
    let stopDrag: (() => void) | undefined;
    let stopCoastFrame: (() => void) | undefined;
    // Degrees turned past the last whole step, so the platter stays under the finger between steps.
    let residual = 0;
    // The value the turn last asked for and the app accepted. A controlled
    // value arrives a render later; until then the platter is drawn from this,
    // so it never flicks back a step.
    let asked: number | null = null;
    // A tick plays once the wheel shows the value it belongs to, so a step
    // the app cancels or never passes back stays silent.
    let expected: { value: number; steps: number } | null = null;
    let expectedLevel: number | null = null;
    let seen = context.store.get().value;
    const unsubscribe = context.store.subscribe(() => {
      const state = context.store.get();
      // The real value has arrived, whatever the app made of the step, so the platter is drawn from it again.
      if (state.value !== seen) {
        seen = state.value;
        asked = null;
      }
      if (expected && state.value === expected.value) {
        const { steps } = expected;
        expected = null;
        context.options().onTick?.(steps);
      }
      if (expectedLevel !== null && state.shuttle === expectedLevel) {
        expectedLevel = null;
        context.options().onShuttleTick?.();
      }
    });

    const degreesPerStep = () => 360 / detentsOf(context.options());
    const angle = () => (asked ?? context.store.get().value) * degreesPerStep() + residual;

    const stopCoast = () => {
      stopCoastFrame?.();
      stopCoastFrame = undefined;
      asked = null;
      if (context.store.get().coasting) {
        context.store.set({ coasting: false });
        context.options().onCoast?.(false);
      }
    };
    context.onDestroy(() => {
      stopDrag?.();
      stopCoast();
      unsubscribe();
    });

    /** Moves the value by whole steps in one change; true when the wheel took them. */
    const step = (steps: number, reason: JogReason, event?: Event) => {
      if (steps === 0) return true;
      const from = asked ?? context.store.get().value;
      const next = from + steps;
      expected = reason === "imperative" ? null : { value: next, steps };
      const accepted = change("value", next, { reason, event });
      if (!accepted) {
        expected = null;
        return false;
      }
      if (reason === "drag" || reason === "coast") asked = next;
      context.options().onStep?.(steps, { reason });
      return true;
    };

    /**
     * Turns the platter by some degrees. Every whole step the turn crosses in
     * this frame goes out as one change; a refused change holds the platter
     * just short of the next step, so it is felt as a stop.
     */
    const turn = (degrees: number, reason: JogReason, event?: Event) => {
      const per = degreesPerStep();
      residual += degrees;
      const steps = Math.trunc(residual / per);
      if (steps !== 0) {
        if (step(steps, reason, event)) residual -= steps * per;
        else {
          residual = clamp(residual, -per * 0.96, per * 0.96);
          if (reason === "coast") stopCoast();
        }
      }
      context.options().onAngle?.(angle());
    };

    const setLevel = (level: number, reason: JogReason, event?: Event) => {
      const options = context.options();
      const next = levelOf(level, options);
      if (next === context.store.get().shuttle) return true;
      expectedLevel = reason === "imperative" ? null : next;
      const accepted = change("shuttle", next, { reason, event });
      if (!accepted) expectedLevel = null;
      // The speed follows the level the store holds, now or once the app passes it back.
      context.store.set({ speed: speedAt(context.store.get().shuttle, options) });
      return accepted;
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("The jog wheel is disabled.");
    };

    const centreOf = (el: HTMLElement) => {
      const box = el.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };
    const angleAt = (x: number, y: number, c: { x: number; y: number }) => (Math.atan2(x - c.x, c.y - y) * 180) / Math.PI;
    const unwrap = (delta: number) => (delta > 180 ? delta - 360 : delta < -180 ? delta + 360 : delta);

    return {
      /** Moves the position by a whole number of steps, forward when positive and back when negative. */
      step: (amount: number) => {
        guard();
        if (typeof amount !== "number" || !Number.isInteger(amount) || amount === 0) {
          throw new Error(`Step takes a whole number of steps other than 0, like 1 or -12, not ${String(amount)}.`);
        }
        stopCoast();
        const before = context.store.get().value;
        if (!step(amount, "imperative")) throw new Error(`The app kept the wheel at ${before}; the step of ${amount} was canceled.`);
        // Controlled, the page may still show the old one: `false` has the agent
        // wait a moment for the app, and fails the step if nothing comes.
        return context.store.get().value === before + amount ? undefined : false;
      },
      residual: () => residual,
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (event: KeyboardEvent) => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const move = stepFromKey(event);
        // The wheel has no ends, so Home and End have nowhere to go.
        if (!move || move.bound) return;
        event.preventDefault();
        stopCoast();
        step(move.direction * (move.size === "large" ? largeOf(context.options()) : 1), "keyboard", event);
      },
      wheel: (event: WheelEvent, el: HTMLElement, carry: { delta: number }) => {
        // The mouse wheel turns the jog only while it has focus, so a page that scrolls past it never moves it.
        if (context.options().disabled || el.ownerDocument.activeElement !== el) return;
        event.preventDefault();
        stopCoast();
        carry.delta += event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
        const steps = Math.trunc(carry.delta / 40);
        if (steps === 0) return;
        carry.delta -= steps * 40;
        step(-steps, "wheel", event);
      },
      pointerdown: (event: PointerEvent, el: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        // A touch stops a spinning wheel dead, as a hand on a platter does.
        stopCoast();
        stopDrag?.();
        context.store.set({ pressed: true, turning: true, holding: true });
        el.focus({ preventScroll: true });
        const centre = centreOf(el);
        let last = angleAt(event.clientX, event.clientY, centre);
        const samples: { t: number; turned: number }[] = [{ t: event.timeStamp, turned: 0 }];
        let turned = 0;
        stopDrag = bindDrag(el, event, {
          threshold: 0,
          cancelOnEscape: false,
          onMove: ({ x, y, event: moveEvent }) => {
            // Too near the centre the angle jumps about, so the wheel waits.
            if (Math.hypot(x - centre.x, y - centre.y) < 10) return;
            const now = angleAt(x, y, centre);
            const delta = unwrap(now - last);
            last = now;
            turned += delta;
            samples.push({ t: moveEvent.timeStamp, turned });
            while (samples.length > 2 && moveEvent.timeStamp - samples[0].t > 100) samples.shift();
            turn(delta, "drag", moveEvent);
          },
          onEnd: (endEvent) => {
            stopDrag = undefined;
            asked = null;
            context.store.set({ turning: false, holding: false });
            const first = samples[0];
            const lastSample = samples[samples.length - 1];
            const span = lastSample.t - first.t;
            // A pause before letting go is a stop, not a fling.
            const fresh = endEvent.timeStamp - lastSample.t < 60;
            const velocity = span > 0 && fresh ? ((lastSample.turned - first.turned) / span) * 1000 : 0;
            if (!context.options().coast || Math.abs(velocity) < FLING || context.options().disabled) return;
            // Let go while turning fast, and the wheel keeps spinning, slowing
            // like a heavy platter: it travels power × velocity in all, the
            // rest shrinking by e every TIME_CONSTANT ms. It runs on Motion's
            // frame clock, so the Speed fader slows it too.
            const travel = velocity * COAST_POWER;
            let elapsed = 0;
            let done = 0;
            context.store.set({ coasting: true });
            context.options().onCoast?.(true);
            const tick = () => {
              elapsed += frameData.delta;
              const at = travel * (1 - Math.exp(-elapsed / COAST_TIME));
              turn(at - done, "coast");
              done = at;
              if (Math.abs(travel - at) < 0.5) {
                stopCoast();
                return;
              }
              if (coasting) frame.update(tick);
            };
            let coasting = true;
            stopCoastFrame = () => {
              coasting = false;
              cancelFrame(tick);
            };
            frame.update(tick);
          },
        });
      },
      shuttleKeydown: (event: KeyboardEvent) => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const { shuttle, levels } = context.store.get();
        if (event.key === "Escape" && shuttle !== 0) {
          event.preventDefault();
          setLevel(0, "release", event);
          context.options().onShuttleAngle?.(0, true);
          return;
        }
        const move = stepFromKey(event);
        if (!move) return;
        event.preventDefault();
        const next = move.bound ? (move.bound === "min" ? -levels : levels) : shuttle + move.direction * (move.size === "large" ? levels : 1);
        if (setLevel(next, "keyboard", event)) {
          const at = context.store.get().shuttle;
          context.options().onShuttleAngle?.(levels ? (at / levels) * SHUTTLE_SWEEP : 0, true);
        }
      },
      shuttleBlur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
        // Focus leaving the ring lets go of it, and it springs back to stop.
        if (context.store.get().shuttle !== 0 && !context.options().disabled) {
          setLevel(0, "release");
          context.options().onShuttleAngle?.(0, true);
        }
      },
      shuttlePointerdown: (event: PointerEvent, ring: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        stopDrag?.();
        context.store.set({ pressed: true, holding: true });
        ring.focus({ preventScroll: true });
        const centre = centreOf(ring);
        let last = angleAt(event.clientX, event.clientY, centre);
        let twist = 0;
        stopDrag = bindDrag(ring, event, {
          threshold: 0,
          onMove: ({ x, y, event: moveEvent }) => {
            if (Math.hypot(x - centre.x, y - centre.y) < 10) return;
            const now = angleAt(x, y, centre);
            twist = clamp(twist + unwrap(now - last), -SHUTTLE_SWEEP, SHUTTLE_SWEEP);
            last = now;
            const { levels } = context.store.get();
            context.options().onShuttleAngle?.(twist, false);
            // Each speed has an equal share of the twist; the first one starts a short way in.
            setLevel(levels ? Math.sign(twist) * Math.ceil((Math.abs(twist) / SHUTTLE_SWEEP) * levels - 0.25) : 0, "drag", moveEvent);
          },
          onEnd: (endEvent) => {
            stopDrag = undefined;
            context.store.set({ holding: false });
            // The ring is sprung: let go and it returns to the middle, and the speed to stop.
            setLevel(0, "release", endEvent);
            context.options().onShuttleAngle?.(0, true);
          },
        });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => state,
      attrs: (state) => ({
        "data-disabled": state.disabled ? "" : undefined,
        "data-coasting": state.coasting ? "" : undefined,
      }),
    }),
    // A jog wheel has no first or last value, so it is a spinbutton: a value
    // that steps up and down, where aria-valuemin and aria-valuemax are
    // optional. A slider needs both ends and reads as a place between them,
    // which a wheel that keeps turning does not have.
    wheel: slot({
      role: "spinbutton",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-valuenow": String(state.value),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-turning": state.turning ? "" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
        style: "touch-action:none;user-select:none;-webkit-user-select:none",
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
    shuttle: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", "Escape"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-valuenow": String(state.shuttle),
        "aria-valuemin": String(-state.levels),
        "aria-valuemax": String(state.levels),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
        "data-on": state.shuttle !== 0 ? "" : undefined,
        style: "touch-action:none;user-select:none;-webkit-user-select:none",
      }),
      on: {
        focusout: (_event, { api }) => api.shuttleBlur(),
        keydown: (event, { api }) => api.shuttleKeydown(event as KeyboardEvent),
        pointerdown: (event, { api, el }) => {
          // A press on the platter inside belongs to the platter.
          if (el && event.target === el) api.shuttlePointerdown(event as PointerEvent, el as HTMLElement);
        },
      },
    }),
  }),
  agent: {
    actions: ["step"],
  },
});

type JogState = {
  value: number;
  shuttle: number;
  speed: number;
  levels: number;
  disabled: boolean;
  turning: boolean;
  coasting: boolean;
  holding: boolean;
  pressed: boolean;
};

export type JogWheelProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible label that names the wheel; pass `aria-label` instead when there is none. */
  label?: ReactNode;
  /** Controlled position, in whole steps. It has no ends. */
  value?: number;
  /** Initial uncontrolled position, in whole steps. Default: 0 */
  defaultValue?: number;
  /** Steps in one full turn, each a detent with its own tick. Default: 32 */
  detents?: number;
  /** Steps that Page Up and Page Down move. Default: 10 */
  largeStep?: number;
  /** Lets a flung wheel keep spinning until it slows or is touched. Off under reduced motion. Default: true */
  inertia?: boolean;
  /** Draws the sprung shuttle ring around the wheel. Default: false */
  shuttle?: boolean;
  /** Controlled shuttle level, from minus to plus the number of speeds; 0 is stopped. */
  shuttleLevel?: number;
  /** Speeds the shuttle steps through either way, slowest first, as multiples of normal. Default: [0.5, 1, 2, 4, 8] */
  shuttleSpeeds?: readonly number[];
  /** Diameter of the wheel in pixels, ring included. Default: 216 */
  size?: number;
  /** Formats the position for the hub and screen readers, such as a timecode. */
  formatValue?: (value: number) => string;
  /** Disables turning, the ring, and agent steps. Default: false */
  disabled?: boolean;
  /** Plays a tick per detent, thinned out at speed, and a click per shuttle speed. Default: false */
  sound?: boolean;
  /** Called with each new position; cancel to refuse it. */
  onValueChange?: (value: number, details: ChangeDetails<JogReason>) => void;
  /** Called with the steps just taken, positive or negative, once the wheel accepted them. */
  onStep?: (steps: number, details: { reason: JogReason }) => void;
  /** Called when the shuttle level changes, and with 0 when the ring springs back. */
  onShuttleChange?: (level: number, details: ChangeDetails<JogReason>) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof jogWheelMessages>;
};

/**
 * An endless jog wheel for moving a value or a playhead a step at a time. It
 * turns with the finger, keeps spinning when flung and stops when touched,
 * reports relative steps with a tick per detent, and can carry a sprung
 * shuttle ring that sets a speed.
 */
export function JogWheel({
  label,
  value,
  defaultValue,
  detents = 32,
  largeStep = 10,
  inertia = true,
  shuttle: withShuttle = false,
  shuttleLevel,
  shuttleSpeeds,
  size = 216,
  formatValue,
  disabled = false,
  sound = false,
  onValueChange,
  onStep,
  onShuttleChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: JogWheelProps) {
  const t = useMessages("jog-wheel", jogWheelMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const shuttleHintId = useId();
  const playNotch = useSound(notchSound, { enabled: sound });
  const playDetent = useSound(detentSound, { enabled: sound, volume: 0.8 });
  const lastTick = useRef({ at: 0, rate: 0 });
  const platter = useMotionValue(0);
  const ring = useMotionValue(0);
  const flash = useMotionValue(0);
  const format = (num: number) => (formatValue ? formatValue(num) : new Intl.NumberFormat(locale).format(num));
  const levels = (shuttleSpeeds ?? [0.5, 1, 2, 4, 8]).filter((speed) => Number.isFinite(speed) && speed > 0);

  const handle = usePrimitive(jogPrimitive, {
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    shuttle: withShuttle ? shuttleLevel : 0,
    detents,
    largeStep,
    shuttleSpeeds,
    coast: inertia && !reduced,
    disabled,
    // An agent's step renders at once, so its result can say what the app did with it.
    onValueChange: onValueChange && ((next, details) => (details.reason === "imperative" ? flushSync(() => onValueChange(next, details)) : onValueChange(next, details))),
    onShuttleChange,
    onStep,
    onAngle: (degrees: number) => platter.jump(degrees),
    onShuttleAngle: (degrees: number, release: boolean) => {
      if (release && !reduced) animate(ring, degrees, { type: "spring", ...SHUTTLE_SPRING });
      else ring.jump(degrees);
    },
    onTick: (steps: number) => {
      // The index light flashes on each detent; reduced motion keeps the flash, which is a colour change.
      flash.jump(1);
      animate(flash, 0, { duration: 0.18, ease: "easeOut" });
      if (!sound) return;
      // At speed, detents come faster than a tick can ring. Ticks are thinned
      // to one every 28 ms and get quieter as the rate climbs, so a fast spin
      // reads as a soft purr and never as noise.
      const now = performance.now();
      const gap = now - lastTick.current.at;
      if (gap < 28) return;
      const rate = (1000 / Math.max(1, gap)) * Math.abs(steps);
      lastTick.current = { at: now, rate };
      playNotch({ volume: clamp(1.15 - rate / 60, 0.3, 1) });
    },
    onShuttleTick: () => playDetent(),
  });

  // Keys and agents glide the platter to its new step; a finger and a coast drive it directly.
  const settled = (state: JogState) => state.value * (360 / detentsOf({ detents })) + handle.api.residual();

  const named = label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel };

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...(label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? t("wheel") }),
      className: cn("group/jog inline-flex w-max flex-col items-center gap-3", disabled && "opacity-45", className),
      children: (state: JogState) => (
        <>
          {label ? (
            <span id={labelId} className="max-w-48 truncate text-sm font-medium text-foreground/80">
              {label}
            </span>
          ) : null}
          <JogFace
            state={state}
            target={settled(state)}
            platter={platter}
            ring={ring}
            flash={flash}
            size={size}
            detents={detentsOf({ detents })}
            withShuttle={withShuttle}
            reduced={reduced}
            spoken={t("valueText", { value: format(state.value) })}
            shown={format(state.value)}
            named={named}
            wheelName={label ? undefined : t("wheel")}
            shuttleName={t("shuttle")}
            shuttleText={
              state.shuttle === 0
                ? t("shuttleStopped")
                : t(state.shuttle > 0 ? "shuttleForward" : "shuttleReverse", { speed: Math.abs(state.speed) })
            }
            hintId={hintId}
            shuttleHintId={shuttleHintId}
          />
          <span id={hintId} hidden>
            {t("hint", { large: largeStep })}
          </span>
          {withShuttle && levels.length > 0 ? (
            <span id={shuttleHintId} hidden>
              {t("shuttleHint")}
            </span>
          ) : null}
        </>
      ),
    },
    "div",
  );
}

/** The ring's return to the middle: quick, with a little overshoot, like a sprung collar. */
const SHUTTLE_SPRING = { stiffness: 520, damping: 26, mass: 0.9 } as const;

type FaceProps = {
  state: JogState;
  target: number;
  platter: MotionValue<number>;
  ring: MotionValue<number>;
  flash: MotionValue<number>;
  size: number;
  detents: number;
  withShuttle: boolean;
  reduced: boolean;
  spoken: string;
  shown: string;
  named: Record<string, string | undefined>;
  wheelName?: string;
  shuttleName: string;
  shuttleText: string;
  hintId: string;
  shuttleHintId: string;
};

function JogFace(props: FaceProps) {
  const { state, target, platter, size, withShuttle, reduced } = props;
  useEffect(() => {
    if (state.turning || state.coasting) return;
    if (reduced) {
      platter.jump(target);
      return;
    }
    const controls = animate(platter, target, { type: "spring", ...SPRING_GLIDE });
    return () => controls.stop();
  }, [platter, target, reduced, state.turning, state.coasting]);

  if (withShuttle && state.levels > 0) {
    // The ring and the platter are siblings, the platter on top: two controls side by side, never one inside the other.
    return (
      <div className="relative grid place-items-center" style={{ width: size, height: size }}>
        <ShuttleRing {...props} size={size} />
        <span className="absolute inset-0 grid place-items-center [&>*]:pointer-events-auto pointer-events-none">
          <Platter {...props} size={size - RING * 2} />
        </span>
      </div>
    );
  }
  return <Platter {...props} size={size} />;
}

/** Width of the shuttle ring, in pixels. */
const RING = 22;

function ShuttleRing({ state, ring, shuttleName, shuttleText, shuttleHintId, reduced }: FaceProps) {
  const turn = useTransform(ring, (deg) => `rotate(${deg}deg)`);
  // Speed marks around the top of the ring, one for each level either way.
  const marks = Array.from({ length: state.levels * 2 + 1 }, (_, i) => i - state.levels);
  return usePart(
    jogPrimitive,
    "shuttle",
    {},
    {
      "aria-label": shuttleName,
      "aria-valuetext": shuttleText,
      "aria-describedby": shuttleHintId,
      className: cn(
        "group/ring absolute inset-0 cursor-grab rounded-full",
        "data-[on]:cursor-grabbing group-data-[disabled]/jog:cursor-not-allowed",
        "outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
      ),
      children: (
        <>
          {/* The ring turns with the hand, up to its stop either way, and springs back. */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border border-border bg-surface-2 shadow-xs"
            style={{ transform: turn }}
          >
            <span
              className="absolute inset-0 rounded-full text-foreground/14"
              style={{
                backgroundImage: "repeating-conic-gradient(currentColor 0deg 1.5deg, transparent 1.5deg 6deg)",
                mask: `radial-gradient(circle closest-side, transparent calc(100% - ${RING - 4}px), #000 calc(100% - ${RING - 4.5}px), #000 calc(100% - 3px), transparent calc(100% - 2.5px))`,
                WebkitMask: `radial-gradient(circle closest-side, transparent calc(100% - ${RING - 4}px), #000 calc(100% - ${RING - 4.5}px), #000 calc(100% - 3px), transparent calc(100% - 2.5px))`,
              }}
            />
            {/* The grip: a raised tab at the top that shows where the ring stands. */}
            <span className="absolute top-[3px] left-1/2 h-[16px] w-[6px] -translate-x-1/2 rounded-full bg-foreground/70" />
          </motion.span>
          {/* Fixed speed marks outside the ring's turn, lit up to the speed it asks for. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            {marks.map((level) => {
              const deg = state.levels ? (level / state.levels) * SHUTTLE_SWEEP : 0;
              const lit = level !== 0 && Math.sign(level) === Math.sign(state.shuttle) && Math.abs(level) <= Math.abs(state.shuttle);
              return (
                <span key={level} className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }}>
                  <span
                    className={cn(
                      "absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full transition-[background-color,scale] duration-150",
                      level === 0 ? "size-1.5 bg-foreground/45" : "h-1.5 w-1 bg-foreground/22",
                      lit && "bg-fader-accent",
                      lit && !reduced && "scale-y-150",
                    )}
                  />
                </span>
              );
            })}
          </span>
        </>
      ),
    },
    "div",
  );
}

function Platter({ platter, flash, size, detents, reduced, spoken, shown, named, wheelName, hintId }: FaceProps) {
  const turn = useTransform(platter, (deg) => `rotate(${deg}deg)`);
  const glow = useTransform(flash, (f) => 0.4 + f * 0.6);
  // One mark per detent on the rim, thinned on a dense wheel so they never blur into grey.
  const every = Math.max(1, Math.ceil(detents / 48));
  const rim = Array.from({ length: Math.ceil(detents / every) }, (_, i) => (i * every * 360) / detents);
  return usePart(
    jogPrimitive,
    "wheel",
    {},
    {
      ...named,
      ...(wheelName && !named["aria-labelledby"] && !named["aria-label"] ? { "aria-label": wheelName } : {}),
      "aria-valuetext": spoken,
      "aria-describedby": hintId,
      className: cn(
        "group/platter relative z-10 grid cursor-grab place-items-center rounded-full",
        "data-[turning]:cursor-grabbing group-data-[disabled]/jog:cursor-not-allowed",
        "outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
      ),
      style: { width: size, height: size },
      children: (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 rounded-full border border-border bg-card shadow-sm",
              "transition-[scale,border-color] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "group-hover/platter:border-border-strong group-data-[turning]/platter:border-border-strong",
              !reduced && "group-data-[turning]/platter:scale-[0.985]",
            )}
          >
            {/* Grooves, like the face of a record; they stay put, so only the marks show the turn. */}
            <span
              className="absolute inset-[10%] rounded-full opacity-60"
              style={{ backgroundImage: "repeating-radial-gradient(circle, transparent 0 3px, color-mix(in oklab, currentColor 6%, transparent) 3px 3.5px)" }}
            />
            {/* A soft top light that never turns, so the platter reads as a raised surface. */}
            <span className="absolute inset-[2px] rounded-full bg-linear-to-b from-foreground/[0.06] to-transparent" />
          </span>
          {/* What turns: a mark per detent on the rim, and a finger dimple. */}
          <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full" style={{ transform: turn }}>
            {rim.map((deg) => (
              <span key={deg} className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }}>
                <span className="absolute top-[5px] left-1/2 h-[7px] w-px -translate-x-1/2 bg-foreground/30" />
              </span>
            ))}
            <span
              className="absolute top-[9%] left-1/2 size-[15%] -translate-x-1/2 rounded-full border border-border bg-surface-2 shadow-inner"
            />
          </motion.span>
          {/* The index: a fixed mark at the top that the detents pass under, and lights as each one clicks. */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute top-[3px] left-1/2 h-[11px] w-[3px] -translate-x-1/2 rounded-full bg-fader-accent"
            style={{ opacity: glow }}
          />
          {/* The hub: the position, which is what the turn is for. */}
          <span
            aria-hidden="true"
            className="pointer-events-none relative grid min-w-[44%] place-items-center rounded-full border border-border bg-background px-2 py-1.5 shadow-xs"
          >
            <span className="max-w-full truncate font-mono text-sm font-medium tabular-nums text-foreground">{shown}</span>
          </span>
        </>
      ),
    },
    "div",
  );
}
