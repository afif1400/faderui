"use client";

import { announce, type ChangeDetails, type CommitDetails, createChange, createCommit, definePrimitive } from "@ui-sdk/core";
import { clamp } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocale, useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { rimTapSound } from "@/lib/sounds/rim-tap";
import { cn } from "@/lib/utils";

/** Default English labels for TapTempo. */
export const tapTempoMessages = {
  name: "Tempo",
  tap: "Tap",
  tapHint: "Tap at least twice in time with the beat; Space and Enter tap too. A pause starts a new count.",
  tempo: "Tempo in BPM",
  bpm: "BPM",
  bpmValue: "{value} BPM",
  half: "Half",
  double: "Double",
  typeRange: "Type a tempo from {min} to {max} BPM.",
  fastest: "{value} BPM, the fastest it goes.",
  slowest: "{value} BPM, the slowest it goes.",
};

export type TempoOptions = {
  /** Slowest tempo in BPM; a gap longer than a beat at this tempo is not a beat. Default: 30 */
  min?: number;
  /** Fastest tempo in BPM; a gap shorter than a beat at this tempo is a stray tap. Default: 300 */
  max?: number;
  /** A gap in milliseconds after which tapping starts a new count. Default: 2 seconds, or longer for a slow `min` */
  resetAfter?: number;
};

/** Taps a tempo is worked out from: the newest ones, so a change of tempo comes through. */
const WINDOW = 12;
/** How far, as a share, a gap may be from the middle gap and still count as a beat. */
const TOLERANCE = 0.2;

function rangeOf(options: TempoOptions) {
  const min = Number.isFinite(options.min) && (options.min as number) > 0 ? (options.min as number) : 30;
  const max = Math.max(min, Number.isFinite(options.max) ? (options.max as number) : 300);
  const resetAfter = Number.isFinite(options.resetAfter) && (options.resetAfter as number) > 0 ? (options.resetAfter as number) : Math.max(2000, (60000 / min) * 1.25);
  return { min, max, resetAfter };
}

/** A gap this many times the run's middle gap is a pause, not a missed beat or two. */
const PAUSE = 2.5;

const middleOf = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)] : (sorted[half - 1] + sorted[half]) / 2;
};

/**
 * The taps since the last pause. A pause is a gap longer than `resetAfter`,
 * or, once there is a beat, a gap well past it: a stop of a second and a half
 * after fast taps starts a new count, even though a slow tempo would allow it.
 */
function currentRun(times: readonly number[], resetAfter: number) {
  let start = 0;
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    const before = times.slice(start, i);
    const beat = before.length >= 2 ? middleOf(before.slice(1).map((time, j) => time - before[j])) : Number.POSITIVE_INFINITY;
    if (gap > resetAfter || gap > beat * PAUSE || gap < 0) start = i;
  }
  return times.slice(start);
}

/**
 * The tempo in BPM, to one decimal, from tap times in milliseconds, or null
 * when there is not yet a beat to go on. Only the taps since the last pause
 * count. Gaps outside the tempo limits are left out, and so is any gap more
 * than a fifth away from the middle gap, so one stray or missed tap does not
 * pull the average.
 */
export function tempoFromTaps(times: readonly number[], options: TempoOptions = {}): number | null {
  const { min, max, resetAfter } = rangeOf(options);
  const run = currentRun(times, resetAfter).slice(-WINDOW);
  const shortest = 60000 / max;
  const longest = 60000 / min;
  const gaps = run
    .slice(1)
    .map((time, i) => time - run[i])
    .filter((gap) => gap >= shortest - 1e-9 && gap <= longest + 1e-9);
  if (gaps.length === 0) return null;
  const middle = middleOf(gaps);
  let kept = gaps.filter((gap) => Math.abs(gap - middle) <= middle * TOLERANCE);
  // Two gaps that disagree have no middle to trust: the newest one is the beat.
  if (kept.length === 0) kept = [gaps[gaps.length - 1]];
  const mean = kept.reduce((sum, gap) => sum + gap, 0) / kept.length;
  return clamp(Math.round((60000 / mean) * 10) / 10, min, max);
}

type TapReason = "tap" | "type" | "keyboard" | "half" | "double" | "imperative";

type TapOptions = {
  bpm?: number;
  defaultBpm?: number;
  min?: number;
  max?: number;
  resetAfter?: number;
  disabled?: boolean;
  onBpmChange?: (bpm: number, details: ChangeDetails<TapReason>) => void;
  onBpmCommit?: (bpm: number, details: CommitDetails) => void;
  onTap?: (time: number, beat: number) => void;
  onTick?: (kind: "tap" | "detent") => void;
  onSettle?: (bpm: number, kind: "found" | "fastest" | "slowest" | "invalid", min: number, max: number) => void;
};

const roundBpm = (bpm: number) => Math.round(bpm * 10) / 10;
const settle = (bpm: number | undefined, options: TapOptions) => {
  const { min, max } = rangeOf(options);
  return roundBpm(clamp(Number.isFinite(bpm) ? (bpm as number) : 120, min, max));
};

const tapPrimitive = definePrimitive({
  name: "tap-tempo",
  options: {
    bpm: "number",
    defaultBpm: "number",
    min: "number",
    max: "number",
    resetAfter: "number",
    disabled: "boolean",
    onBpmChange: "callback",
    onBpmCommit: "callback",
    onTap: "callback",
    onTick: "callback",
    onSettle: "callback",
  },
  // What an agent reads: the tempo and the limits it can be set within.
  controlled: ["bpm", "min", "max", "disabled"],
  commits: ["bpm"],
  state: (options: TapOptions) => ({
    bpm: settle(options.bpm ?? options.defaultBpm, options),
    min: rangeOf(options).min,
    max: rangeOf(options).max,
    disabled: Boolean(options.disabled),
    // When a beat fell, on the page clock, and its place in the bar: the light pulses from it.
    anchor: 0,
    anchorBeat: 0,
    run: 0,
    taps: 0,
  }),
  sync: (options: TapOptions) => ({
    min: rangeOf(options).min,
    max: rangeOf(options).max,
    disabled: Boolean(options.disabled),
    ...(options.bpm !== undefined ? { bpm: settle(options.bpm, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const commitBpm = createCommit(context);
    let times: number[] = [];
    let runCount = 0;
    let keyTapAt = Number.NEGATIVE_INFINITY;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let runStartBpm: number | null = null;
    // Whether the tempo field holds typed text not yet set.
    let edited = false;
    // A sound plays once the tempo shows the change it belongs to.
    let expected: number | null = null;
    const unsubscribe = context.store.subscribe(() => {
      if (expected !== null && context.store.get().bpm === expected) {
        expected = null;
        context.options().onTick?.("detent");
      }
    });
    context.onDestroy(() => {
      clearTimeout(settleTimer);
      unsubscribe();
    });
    context.onOptions((options) => {
      if (options.bpm !== undefined) return;
      const next = settle(context.store.get().bpm, options);
      if (next !== context.store.get().bpm) context.store.set({ bpm: next });
    });

    const now = () => (typeof performance === "undefined" ? Date.now() : performance.now());

    /** One tempo change; true when the app took it. */
    const set = (bpm: number, reason: TapReason, event?: Event, sound = true) => {
      const next = settle(bpm, context.options());
      if (next === context.store.get().bpm) return true;
      expected = sound && reason !== "tap" && reason !== "imperative" ? next : null;
      const accepted = change("bpm", next, { reason, event });
      if (!accepted) {
        expected = null;
        return false;
      }
      if (reason !== "tap") context.store.set({ anchor: now(), anchorBeat: 0 });
      commitBpm("bpm", context.store.get().bpm, { reason, event });
      return true;
    };

    const tap = (time: number, event?: Event) => {
      if (context.options().disabled) return;
      const options = context.options();
      const { resetAfter } = rangeOf(options);
      // The same rule as the maths: after a pause, or a clock that jumps back, the count starts over.
      times = currentRun([...times, time].slice(-WINDOW * 2), resetAfter);
      if (times.length === 1) runStartBpm = context.store.get().bpm;
      // Counted apart from the kept taps, so the bar keeps counting past the newest few.
      runCount = times.length === 1 ? 1 : runCount + 1;
      const run = runCount;
      context.options().onTap?.(time, run - 1);
      context.options().onTick?.("tap");
      const found = tempoFromTaps(times, options);
      const state = context.store.get();
      context.store.set({ run, taps: state.taps + 1 });
      if (found !== null && set(found, "tap", event)) {
        // The beat lands on this tap, and the count starts from the first.
        context.store.set({ anchor: time, anchorBeat: run - 1 });
      }
      // When tapping stops, the tempo it found is said once.
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        context.store.set({ run: 0 });
        const bpm = context.store.get().bpm;
        if (runStartBpm !== null && bpm !== runStartBpm) context.options().onSettle?.(bpm, "found", context.store.get().min, context.store.get().max);
      }, Math.min(resetAfter, 1500));
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("Tap Tempo is disabled.");
    };

    const api = {
      tap,
      /** Sets the tempo in BPM, within the limits the entry lists. */
      setBpm: (bpm: number) => {
        guard();
        const { min, max } = rangeOf(context.options());
        if (typeof bpm !== "number" || !Number.isFinite(bpm)) throw new Error(`setBpm takes a tempo in BPM as a number, not ${String(bpm)}.`);
        if (bpm < min || bpm > max) throw new Error(`The tempo runs from ${min} to ${max} BPM; ${bpm} is outside.`);
        const before = context.store.get().bpm;
        if (!set(bpm, "imperative")) throw new Error(`The app kept the tempo at ${before} BPM; the change was canceled.`);
        // Controlled, the page may still show the old one: `false` has the agent
        // wait a moment for the app, and fails the step if nothing comes.
        return context.store.get().bpm === settle(bpm, context.options()) ? undefined : false;
      },
      scale: (factor: 0.5 | 2, event?: Event) => {
        if (context.options().disabled) return;
        const { bpm, min, max } = context.store.get();
        const next = roundBpm(bpm * factor);
        if (next < min || next > max) return;
        if (set(next, factor === 2 ? "double" : "half", event)) context.options().onSettle?.(context.store.get().bpm, "found", min, max);
      },
      /** A typed tempo: clamped to the limits and said, or refused and said when it is not a number. */
      type: (text: string, event?: Event) => {
        if (context.options().disabled) return;
        const { min, max } = rangeOf(context.options());
        const parsed = Number.parseFloat(text.replace(",", ".").replace(/[^\d.+-]/g, ""));
        if (!Number.isFinite(parsed)) {
          context.options().onSettle?.(context.store.get().bpm, "invalid", min, max);
          return;
        }
        const accepted = set(parsed, "type", event);
        if (accepted && parsed > max) context.options().onSettle?.(max, "fastest", min, max);
        else if (accepted && parsed < min) context.options().onSettle?.(min, "slowest", min, max);
      },
      buttonKeydown: (event: KeyboardEvent) => {
        if (event.key !== " " && event.key !== "Enter") return;
        // Space and Enter tap on press; the browser's own click from them is held back.
        event.preventDefault();
        if (event.repeat) return;
        keyTapAt = event.timeStamp;
        tap(event.timeStamp, event);
      },
      buttonPointerdown: (event: PointerEvent, pad: HTMLElement) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        // Safari does not focus a pressed button, and the keys should go on from the pad.
        event.preventDefault();
        pad.focus({ preventScroll: true });
        tap(event.timeStamp, event);
      },
      /** A click with no pointer or key behind it, as a screen reader sends, taps too. */
      press: (event?: Event) => {
        const mouse = event as MouseEvent | undefined;
        if (!mouse || mouse.detail > 0) return;
        if (mouse.timeStamp - keyTapAt < 1000) return;
        tap(mouse.timeStamp || now(), event);
      },
      edit: () => {
        edited = true;
      },
      /** Sets what was typed in the field, if anything was. */
      submit: (value: string, event?: Event) => {
        if (!edited) return;
        edited = false;
        api.type(value, event);
      },
      inputKeydown: (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          edited = false;
          return;
        }
        if (context.options().disabled) return;
        const { bpm, min, max } = context.store.get();
        const step = event.shiftKey ? 10 : event.altKey ? 0.1 : 1;
        let next: number | null = null;
        switch (event.key) {
          case "ArrowUp":
            next = bpm + step;
            break;
          case "ArrowDown":
            next = bpm - step;
            break;
          case "PageUp":
            next = bpm + 10;
            break;
          case "PageDown":
            next = bpm - 10;
            break;
          case "Home":
            next = min;
            break;
          case "End":
            next = max;
            break;
          default:
            return;
        }
        // Only a step replaces what was typed. After Tab, Shift or a move of the caret it is still there to set.
        edited = false;
        event.preventDefault();
        // A step from a whole tempo stays whole: 119.8 goes up to 120, not 120.8.
        if (step === 1 && (event.key === "ArrowUp" || event.key === "ArrowDown") && !Number.isInteger(bpm)) {
          next = event.key === "ArrowUp" ? Math.ceil(bpm) : Math.floor(bpm);
        }
        set(clamp(next, min, max), "keyboard", event);
      },
    };
    return api;
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => state,
      attrs: (state) => ({ "data-disabled": state.disabled ? "" : undefined }),
    }),
    pad: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press(event),
      keys: ["Enter", " "],
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-tapping": state.run > 0 ? "" : undefined,
        // Taps never double-tap zoom or wait for one.
        style: "touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none",
      }),
      on: {
        keydown: (event, { api }) => api.buttonKeydown(event as KeyboardEvent),
        pointerdown: (event, { api, el }) => {
          if (el) api.buttonPointerdown(event as PointerEvent, el as HTMLElement);
        },
      },
    }),
    readout: slot({
      role: "spinbutton",
      focus: "native",
      keys: ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Enter", "Escape"],
      attrs: (state) => ({
        "aria-valuenow": String(state.bpm),
        "aria-valuemin": String(state.min),
        "aria-valuemax": String(state.max),
        "aria-disabled": state.disabled ? "true" : undefined,
        "aria-readonly": state.disabled ? "true" : undefined,
      }),
      on: {
        input: (_event, { api }) => api.edit(),
        keydown: (event, { api, el }) => {
          if ((event as KeyboardEvent).key === "Enter") {
            event.preventDefault();
            api.submit((el as HTMLInputElement).value, event);
            return;
          }
          api.inputKeydown(event as KeyboardEvent);
        },
        // Leaving the field sets what was typed in it.
        focusout: (event, { api, el }) => api.submit((el as HTMLInputElement).value, event),
      },
    }),
    half: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.scale(0.5, event),
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.disabled || roundBpm(state.bpm / 2) < state.min ? "true" : undefined,
      }),
    }),
    double: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.scale(2, event),
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.disabled || roundBpm(state.bpm * 2) > state.max ? "true" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["setBpm"],
  },
});

type TapState = {
  bpm: number;
  min: number;
  max: number;
  disabled: boolean;
  anchor: number;
  anchorBeat: number;
  run: number;
  taps: number;
};

export type TapTempoProps = Omit<ComponentProps<"div">, "onChange" | "children"> & {
  /** Visible name; without one, `aria-label` or the default "Tempo" names it. */
  label?: ReactNode;
  /** Controlled tempo in BPM. */
  bpm?: number;
  /** Initial uncontrolled tempo in BPM. Default: 120 */
  defaultBpm?: number;
  /** Slowest tempo in BPM. Default: 30 */
  min?: number;
  /** Fastest tempo in BPM. Default: 300 */
  max?: number;
  /** A pause in milliseconds after which tapping starts a new count. Default: 2 seconds, or longer for a slow `min` */
  resetAfter?: number;
  /** Beats in a bar, shown as lights that count along. Default: 4 */
  beats?: number;
  /** Pulses the beat lights at the tempo; they rest while disabled. Default: true */
  pulse?: boolean;
  /** Disables tapping, typing and the buttons, for people and agents. Default: false */
  disabled?: boolean;
  /** Plays a knock on each tap and a detent when a typed, keyed, halved or doubled tempo lands. Default: false */
  sound?: boolean;
  /** Called with each new tempo; cancel to refuse it. */
  onBpmChange?: (bpm: number, details: ChangeDetails<TapReason>) => void;
  /** Called when a tempo is set: after each tap that finds one, and each typed, keyed, halved, doubled or agent change. */
  onBpmCommit?: (bpm: number, details: CommitDetails) => void;
  /** Called on every tap with its time on the page clock (`performance.now()`) and its place in the count from 0, so you can line a beat up with it. */
  onTap?: (time: number, beat: number) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof tapTempoMessages>;
};

/**
 * A tap tempo button: tap along with a beat and it finds the tempo, steady
 * through a stray tap, starting over after a pause. The tempo can be typed,
 * stepped, halved and doubled, and a light pulses on the beat.
 */
export function TapTempo({
  label,
  bpm,
  defaultBpm,
  min,
  max,
  resetAfter,
  beats = 4,
  pulse = true,
  disabled = false,
  sound = false,
  onBpmChange,
  onBpmCommit,
  onTap,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: TapTempoProps) {
  const t = useMessages("tap-tempo", tapTempoMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const playTap = useSound(rimTapSound, { enabled: sound });
  const playDetent = useSound(detentSound, { enabled: sound });
  const number = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
  // The field always shows one decimal, as a tap tempo display does, so its width holds steady while tapping.
  const display = (value: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }).format(value);

  const handle = usePrimitive(tapPrimitive, {
    bpm,
    defaultBpm: bpm === undefined ? defaultBpm : undefined,
    min,
    max,
    resetAfter,
    disabled,
    // Each change renders at once, so a commit right after it, and an agent's result, read what the app did with it.
    onBpmChange: onBpmChange && ((next, details) => flushSync(() => onBpmChange(next, details))),
    onBpmCommit,
    onTap,
    onTick: (kind: "tap" | "detent") => (kind === "tap" ? playTap() : playDetent()),
    onSettle: (value: number, kind: "found" | "fastest" | "slowest" | "invalid", low: number, high: number) => {
      if (kind === "invalid") announce(t("typeRange", { min: number(low), max: number(high) }));
      else announce(t(kind === "found" ? "bpmValue" : kind, { value: number(value) }));
    },
  });

  const count = Math.max(1, Math.min(16, Math.round(Number.isFinite(beats) ? beats : 4)));

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...(label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? t("name") }),
      className: cn(
        "inline-flex max-w-full min-w-0 flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-border bg-card p-3 pr-5 shadow-xs",
        disabled && "opacity-45",
        className,
      ),
      children: (state: TapState) => (
        <>
          {/* A disabled control rests: its lights show the tempo without pulsing. */}
          <Pad state={state} label={t("tap")} hintId={hintId} reduced={reduced} pulse={pulse && !state.disabled} />
          {/* Room for "300.0 BPM", so the buttons beside it never move as the tempo changes. */}
          <div className="flex min-w-34 flex-col gap-2">
            {label ? (
              <span id={labelId} className="truncate text-xs font-medium text-muted-foreground">
                {label}
              </span>
            ) : null}
            <div className="flex items-baseline gap-1.5">
              <Readout state={state} label={t("tempo")} valueText={t("bpmValue", { value: number(state.bpm) })} format={display} />
              <span aria-hidden="true" className="font-mono text-xs font-medium tracking-wide text-muted-foreground">
                {t("bpm")}
              </span>
            </div>
            <BeatLights state={state} count={count} reduced={reduced} pulse={pulse && !state.disabled} />
          </div>
          <div className="flex items-center gap-1.5">
            <ScaleButton slot="half" label={t("half")} />
            <ScaleButton slot="double" label={t("double")} />
          </div>
          <span id={hintId} hidden>
            {t("tapHint")}
          </span>
        </>
      ),
    },
    "div",
  );
}

/** Runs an endless pulse on an element, in step with the beat anchor. */
function usePulse(ref: React.RefObject<HTMLElement | null>, keyframes: Keyframe[] | null, period: number, offset: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !keyframes || !(period > 0) || typeof el.animate !== "function") return;
    const animation = el.animate(keyframes, { duration: period, iterations: Number.POSITIVE_INFINITY, easing: "linear" });
    const elapsed = performance.now() - offset;
    animation.currentTime = ((elapsed % period) + period) % period;
    return () => animation.cancel();
  }, [ref, keyframes, period, offset]);
}

const PAD_PULSE: Keyframe[] = [
  { transform: "scale(1.45)", opacity: 1, offset: 0 },
  { transform: "scale(1)", opacity: 0.32, offset: 0.4 },
  { transform: "scale(1)", opacity: 0.32, offset: 1 },
];
const PAD_PULSE_REDUCED: Keyframe[] = [
  { opacity: 1, offset: 0 },
  { opacity: 1, offset: 0.12 },
  { opacity: 0.32, offset: 0.14 },
  { opacity: 0.32, offset: 1 },
];

function Pad({ state, label, hintId, reduced, pulse }: { state: TapState; label: string; hintId: string; reduced: boolean; pulse: boolean }) {
  const light = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const beat = 60000 / state.bpm;
  usePulse(light, pulse ? (reduced ? PAD_PULSE_REDUCED : PAD_PULSE) : null, beat, state.anchor);
  // Each tap flashes a ring inside the pad, so a tap is felt even before there is a tempo.
  useEffect(() => {
    const el = ring.current;
    if (!el || state.taps === 0 || typeof el.animate !== "function") return;
    const animation = el.animate(
      reduced
        ? [{ opacity: 0.9 }, { opacity: 0 }]
        : [
            { opacity: 0.9, transform: "scale(0.92)" },
            { opacity: 0, transform: "scale(1.06)" },
          ],
      { duration: 320, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
    );
    return () => animation.cancel();
  }, [state.taps, reduced]);

  return usePart(
    tapPrimitive,
    "pad",
    {},
    {
      "aria-describedby": hintId,
      className: cn(
        "relative grid size-22 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-border bg-surface-2 text-sm font-semibold tracking-wide text-foreground uppercase",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_1px_2px_rgb(0_0_0/0.12)]",
        "transition-[scale,background-color,border-color] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong active:scale-[0.96] active:bg-surface-3 motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "aria-disabled:cursor-not-allowed aria-disabled:active:scale-100",
      ),
      children: (
        <>
          <span ref={ring} aria-hidden="true" className="pointer-events-none absolute inset-1.5 rounded-lg border-2 border-fader-accent opacity-0" />
          <span aria-hidden="true" className="absolute top-2.5 right-2.5 grid size-2 place-items-center">
            <span ref={light} className="size-2 rounded-full bg-fader-accent opacity-30 shadow-[0_0_6px_var(--fader-accent)]" />
          </span>
          {label}
        </>
      ),
    },
    "button",
  );
}

function Readout({ state, label, valueText, format }: { state: TapState; label: string; valueText: string; format: (value: number) => string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? format(state.bpm);
  return usePart(
    tapPrimitive,
    "readout",
    {},
    {
      "aria-label": label,
      "aria-valuetext": valueText,
      type: "text",
      inputMode: "decimal",
      autoComplete: "off",
      spellCheck: false,
      readOnly: state.disabled,
      value: text,
      // As wide as its digits and the decimal point, so BPM sits right after it; it only widens past 99.9.
      style: { width: `calc(${Math.max(2, text.replace(/\D/g, "").length)}ch + 0.3em + 2px)` },
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
      onFocus: (event: React.FocusEvent<HTMLInputElement>) => event.target.select(),
      // The field's own handlers set what was typed; these only end the draft.
      onBlur: () => setDraft(null),
      onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Escape") {
          setDraft(null);
        } else if (["Enter", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) {
          setDraft(null);
        }
      },
      className: cn(
        "max-w-[7ch] min-w-0 rounded-md bg-transparent p-0 text-3xl leading-none font-semibold tracking-tight tabular-nums text-foreground",
        "outline-none focus-visible:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring",
      ),
    },
    "input",
  );
}

function BeatLights({ state, count, reduced, pulse }: { state: TapState; count: number; reduced: boolean; pulse: boolean }) {
  return (
    <span aria-hidden="true" className="flex items-center gap-1.5">
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the lights are fixed places in the bar.
        <BeatLight key={i} index={i} count={count} state={state} reduced={reduced} pulse={pulse} />
      ))}
    </span>
  );
}

function BeatLight({ index, count, state, reduced, pulse }: { index: number; count: number; state: TapState; reduced: boolean; pulse: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const beat = 60000 / state.bpm;
  const bar = beat * count;
  // Each light comes on for its own beat of the bar, the first one counted from the first tap.
  const place = (((index - state.anchorBeat) % count) + count) % count;
  const share = 1 / count;
  const frames: Keyframe[] | null = pulse
    ? reduced
      ? [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: share * 0.85 },
          { opacity: 0.22, offset: share * 0.86 },
          { opacity: 0.22, offset: 1 },
        ]
      : [
          { opacity: 1, transform: "scaleY(1.5)", offset: 0 },
          { opacity: 0.55, transform: "scaleY(1)", offset: share * 0.6 },
          { opacity: 0.22, transform: "scaleY(1)", offset: share },
          { opacity: 0.22, transform: "scaleY(1)", offset: 1 },
        ]
    : null;
  const keyed = useStableFrames(frames);
  usePulse(ref, keyed, bar, state.anchor + place * beat);
  return <span ref={ref} className={cn("h-1.5 rounded-full bg-foreground opacity-20", index === 0 ? "w-4" : "w-2.5")} />;
}

/** Keeps the same keyframes object while its content is the same, so a pulse is not restarted on every render. */
function useStableFrames(frames: Keyframe[] | null) {
  const ref = useRef<{ key: string; frames: Keyframe[] | null }>({ key: "", frames: null });
  const key = JSON.stringify(frames);
  if (ref.current.key !== key) ref.current = { key, frames };
  return ref.current.frames;
}

function ScaleButton({ slot, label }: { slot: "half" | "double"; label: string }) {
  return usePart(
    tapPrimitive,
    slot,
    {},
    {
      className: cn(
        "inline-flex h-8 cursor-pointer items-center rounded-full px-3 text-xs font-medium text-foreground/80",
        CHIP,
        "transition-[background-color,color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:text-foreground active:scale-[0.95] motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:active:scale-100 aria-disabled:hover:border-border",
      ),
      children: label,
    },
    "button",
  );
}
