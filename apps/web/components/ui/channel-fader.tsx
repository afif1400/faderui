"use client";

import {
  bindDrag,
  type ChangeDetails,
  type CommitDetails,
  createChange,
  createCommit,
  definePrimitive,
} from "@ui-sdk/core";
import { clamp, decimalsOf, fractionOf, type NumberScale, scrubTo, stepBy, stepFromKey, valueAt } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { SPRING_GLIDE } from "@/lib/ease";
import { useLocale, useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { toggleOffSound } from "@/lib/sounds/toggle-off";
import { toggleOnSound } from "@/lib/sounds/toggle-on";
import { cn } from "@/lib/utils";

/** Default English labels for ChannelFader and ChannelFaderGroup. */
export const channelFaderMessages = {
  mute: "Mute",
  solo: "Solo",
  muteShort: "M",
  soloShort: "S",
  silent: "−∞",
  valueTextDb: "{value} dB",
  valueTextSilent: "Silent",
  valueText: "{value}",
  muted: "muted",
  silenced: "silenced by solo",
  withState: "{value}, {state}",
  meter: "Signal",
  meterText: "Peak {value} dB",
  meterTextSilent: "No signal",
  hint: "Drag the fader or use the arrow keys. Hold Shift to drag finely. Page Up and Page Down take large steps. Double-click to reset.",
  desk: "Mixer",
};

/** How the fader's travel maps to its values. */
export type ChannelFaderScale = "db" | "linear";

type FaderReason = "drag" | "track-press" | "keyboard" | "reset" | "press" | "imperative";

type FaderOptions = {
  level?: number;
  defaultLevel?: number;
  muted?: boolean;
  defaultMuted?: boolean;
  soloed?: boolean;
  defaultSoloed?: boolean;
  silenced?: boolean;
  scale?: string;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  detents?: readonly number[];
  resetLevel?: number;
  disabled?: boolean;
  onLevelChange?: (level: number, details: ChangeDetails<FaderReason>) => void;
  onLevelCommit?: (level: number, details: CommitDetails) => void;
  onMutedChange?: (muted: boolean, details: ChangeDetails<FaderReason>) => void;
  onSoloedChange?: (soloed: boolean, details: ChangeDetails<FaderReason>) => void;
  onDetent?: () => void;
  onLatch?: (on: boolean) => void;
  valueText?: (level: number) => string;
};

/**
 * A console taper: the travel follows the fourth root of the gain, so the
 * last 20 dB around unity get about half the throw and the quiet end packs
 * tight, as on a desk.
 */
const DB_SCALE: NumberScale = { to: (db) => 10 ** (db / 80), from: (position) => 80 * Math.log10(position) };

function rangeOf(options: FaderOptions) {
  const db = options.scale !== "linear";
  const min = Number.isFinite(options.min) ? (options.min as number) : db ? -60 : 0;
  const max = Math.max(min, Number.isFinite(options.max) ? (options.max as number) : db ? 6 : 100);
  const step = options.step && options.step > 0 ? options.step : db ? 0.5 : 1;
  const largeStep = options.largeStep && options.largeStep > 0 ? options.largeStep : db ? 6 : step * 10;
  const points = (options.detents ?? (db ? [0] : [])).filter((point) => point >= min && point <= max);
  // A detent holds the fader within 1 dB, or 2% of a linear range.
  const snap = points.length ? { points, threshold: db ? 1 : (max - min) * 0.02 } : undefined;
  return { db, min, max, step, largeStep, points, snap, scale: db ? DB_SCALE : ("linear" as const) };
}

const settle = (raw: number, options: FaderOptions) => {
  const { min, max, step } = rangeOf(options);
  return scrubTo(clamp(raw, min, max), { min, max, step }, { snap: false }).value;
};

/** Where a double-click returns: unity on a dB fader, as on a console. */
const resetOf = (options: FaderOptions) => {
  const { db, min, max } = rangeOf(options);
  const home = db && min <= 0 && max >= 0 ? 0 : (options.defaultLevel ?? min);
  return settle(options.resetLevel ?? home, options);
};

/** The first level: the default, else unity on a dB fader, else min. */
const startOf = (options: FaderOptions) => {
  const { db, min, max } = rangeOf(options);
  return settle(options.defaultLevel ?? (db && min <= 0 && max >= 0 ? 0 : min), options);
};

const faderPrimitive = definePrimitive({
  name: "channel-fader",
  options: {
    level: "number",
    defaultLevel: "number",
    muted: "boolean",
    defaultMuted: "boolean",
    soloed: "boolean",
    defaultSoloed: "boolean",
    silenced: "boolean",
    scale: "string",
    min: "number",
    max: "number",
    step: "number",
    largeStep: "number",
    detents: "value",
    resetLevel: "number",
    disabled: "boolean",
    onLevelChange: "callback",
    onLevelCommit: "callback",
    onMutedChange: "callback",
    onSoloedChange: "callback",
    onDetent: "callback",
    onLatch: "callback",
    valueText: "value",
  },
  // What an agent reads: the level, mute, solo, and whether another channel's
  // solo has silenced this one.
  controlled: ["level", "muted", "soloed", "silenced", "min", "max", "disabled"],
  commits: ["level"],
  state: (options: FaderOptions) => ({
    level: options.level !== undefined ? settle(options.level, options) : startOf(options),
    muted: Boolean(options.muted ?? options.defaultMuted),
    soloed: Boolean(options.soloed ?? options.defaultSoloed),
    silenced: Boolean(options.silenced),
    min: rangeOf(options).min,
    max: rangeOf(options).max,
    disabled: Boolean(options.disabled),
    dragging: false,
    pressed: false,
  }),
  sync: (options: FaderOptions) => ({
    silenced: Boolean(options.silenced),
    min: rangeOf(options).min,
    max: rangeOf(options).max,
    disabled: Boolean(options.disabled),
    ...(options.level !== undefined ? { level: settle(options.level, options) } : {}),
    ...(options.muted !== undefined ? { muted: options.muted } : {}),
    ...(options.soloed !== undefined ? { soloed: options.soloed } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const commitLevel = createCommit(context);
    let stopDrag: (() => void) | undefined;
    let lastTap = { at: -Infinity, y: 0 };
    // A detent clicks only when the fader really shows it, so a change the
    // app cancels or never passes back stays silent.
    let expected: number | null = null;
    // Mute and solo latch audibly only once the strip shows the new state.
    let expectedFlag: { key: "muted" | "soloed"; value: boolean } | null = null;
    const unsubscribe = context.store.subscribe(() => {
      const state = context.store.get();
      if (expected !== null && state.level === expected) {
        expected = null;
        context.options().onDetent?.();
      }
      if (expectedFlag && state[expectedFlag.key] === expectedFlag.value) {
        const { value } = expectedFlag;
        expectedFlag = null;
        context.options().onLatch?.(value);
      }
    });
    context.onDestroy(() => {
      stopDrag?.();
      unsubscribe();
    });
    context.onOptions((options) => {
      if (options.level !== undefined) return;
      const { level } = context.store.get();
      const next = settle(level, options);
      if (next !== level) context.store.set({ level: next });
    });

    const setLevel = (next: number, reason: FaderReason, event?: Event) => {
      const previous = context.store.get().level;
      if (next === previous) return false;
      const { points, min, max } = rangeOf(context.options());
      const crossed = points.some((point) => point === next || (previous - point) * (next - point) < 0);
      expected = reason !== "imperative" && (crossed || next === min || next === max) ? next : null;
      // An app that holds the level renders it here, so every commit reads the one the strip shows.
      const accepted = flushSync(() => change("level", next, { reason, event }));
      if (!accepted) expected = null;
      if (accepted && reason !== "drag" && reason !== "track-press") commitLevel("level", context.store.get().level, { reason, event });
      return accepted;
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("The channel fader is disabled.");
    };

    // An agent's change renders at once, so its answer comes from what the strip
    // shows after it. `false` means the app has not taken it: the agent waits a
    // moment, and the step fails if nothing comes.
    const agentFlag = (key: "muted" | "soloed", next: unknown) => {
      guard();
      if (typeof next !== "boolean") throw new Error(`${key === "muted" ? "Mute" : "Solo"} takes true or false, not ${String(next)}.`);
      if (context.store.get()[key] === next) return next;
      expectedFlag = null;
      if (!flushSync(() => change(key, next, { reason: "imperative" }))) {
        throw new Error(`The app kept ${key === "muted" ? "mute" : "solo"} ${next ? "off" : "on"}; the change was canceled.`);
      }
      // A mute turned off must not answer with its own `false`, which reads as a failure.
      return context.store.get()[key] === next ? undefined : false;
    };

    const stepped = (direction: 1 | -1, size: "step" | "large" | "small") => {
      const { min, max, step, largeStep, snap } = rangeOf(context.options());
      return stepBy(context.store.get().level, { direction, size }, { min, max, step, largeStep, smallStep: step, snap });
    };

    // The cap's centre travels the track less half a cap at each end.
    const travelOf = (track: HTMLElement) => {
      const box = track.getBoundingClientRect();
      return { top: box.top + CAP / 2, height: Math.max(1, box.height - CAP) };
    };
    const fractionAt = (y: number, track: HTMLElement) => {
      const { top, height } = travelOf(track);
      return clamp(1 - (y - top) / height, 0, 1);
    };

    return {
      /** Sets the level, inside the range and on the step grid. */
      setLevel: (level: number) => {
        guard();
        const options = context.options();
        const { min, max, step } = rangeOf(options);
        if (typeof level !== "number" || !Number.isFinite(level)) {
          throw new Error(`The fader takes a finite number, not ${String(level)}.`);
        }
        if (level < min || level > max) throw new Error(`The fader runs from ${min} to ${max}; ${level} is outside.`);
        if (settle(level, options) !== level) throw new Error(`The fader moves in steps of ${step}; ${level} falls between them.`);
        const before = context.store.get().level;
        if (level === before) return before;
        if (!setLevel(level, "imperative")) {
          throw new Error(`The app kept the fader at ${before}; the change to ${level} was canceled.`);
        }
        const after = context.store.get().level;
        return after === before ? false : after;
      },
      /** Turns mute on or off. */
      setMuted: (muted: boolean) => agentFlag("muted", muted),
      /** Turns solo on or off; in a group, a solo silences every channel without one. */
      setSoloed: (soloed: boolean) => agentFlag("soloed", soloed),
      toggle: (key: "muted" | "soloed", event?: Event) => {
        if (context.options().disabled) return;
        const next = !context.store.get()[key];
        expectedFlag = { key, value: next };
        if (!change(key, next, { reason: "press", event })) expectedFlag = null;
      },
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (event: KeyboardEvent) => {
        const state = context.store.get();
        if (state.pressed && !state.dragging) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const move = stepFromKey(event, { orientation: "vertical" });
        if (!move) return;
        event.preventDefault();
        const { min, max } = rangeOf(context.options());
        setLevel(move.bound ? (move.bound === "min" ? min : max) : stepped(move.direction, move.size), "keyboard", event);
      },
      pointerdown: (event: PointerEvent, track: HTMLElement, cap: HTMLElement | null) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        context.store.set({ pressed: true });
        cap?.focus({ preventScroll: true });
        stopDrag?.();
        if (event.timeStamp - lastTap.at < 320 && Math.abs(event.clientY - lastTap.y) < 16) {
          lastTap = { at: -Infinity, y: 0 };
          setLevel(resetOf(context.options()), "reset", event);
          return;
        }
        const options = context.options();
        const { min, max, step, snap, scale } = rangeOf(options);
        const startLevel = context.store.get().level;
        const onCap = Boolean(cap && event.target instanceof Node && cap.contains(event.target));
        // A press on the cap takes hold of it where it is; a press on the
        // track brings the cap to the finger first.
        let raw = onCap ? fractionOf(startLevel, { min, max }, scale) : fractionAt(event.clientY, track);
        if (!onCap) setLevel(scrubTo(valueAt(raw, { min, max }, scale), { min, max, step, snap }).value, "track-press", event);
        let moved = false;
        let lastY = event.clientY;
        const { height } = travelOf(track);
        stopDrag = bindDrag(track, event, {
          threshold: onCap ? 2 : 0,
          cancelOnEscape: true,
          onStart: () => {
            moved = true;
            context.store.set({ dragging: true });
          },
          onMove: ({ y, event: moveEvent }) => {
            const now = rangeOf(context.options());
            // Travel since the last report, counted from the press, so the cap
            // stays under the finger through the drag threshold too.
            raw = clamp(raw - ((y - lastY) / height) * (moveEvent.shiftKey ? 0.1 : 1), 0, 1);
            lastY = y;
            const next = scrubTo(valueAt(raw, { min: now.min, max: now.max }, now.scale), now).value;
            setLevel(next, "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ dragging: false });
            if (!moved && onCap) lastTap = { at: endEvent.timeStamp, y: endEvent.clientY };
            if (canceled && endEvent.type !== "pointercancel") setLevel(startLevel, "drag", endEvent);
            if (moved || !onCap) commitLevel("level", context.store.get().level, { reason: "drag", event: endEvent });
          },
        });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({
        level: state.level,
        muted: state.muted,
        soloed: state.soloed,
        silenced: state.silenced,
        min: state.min,
        max: state.max,
        disabled: state.disabled,
        dragging: state.dragging,
      }),
      attrs: (state) => ({
        "data-muted": state.muted ? "" : undefined,
        "data-soloed": state.soloed ? "" : undefined,
        "data-silenced": state.silenced ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    track: slot({
      on: {
        pointerdown: (event, { api, el }) => {
          if (!el) return;
          api.pointerdown(event as PointerEvent, el as HTMLElement, (el as HTMLElement).querySelector("[data-slot=channel-fader-cap]"));
        },
      },
    }),
    cap: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "vertical",
        "aria-valuenow": String(state.level),
        "aria-valuemin": String(state.min),
        "aria-valuemax": String(state.max),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-dragging": state.dragging ? "" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
      }),
      on: {
        focusout: (_event, { api }) => api.blur(),
        keydown: (event, { api }) => api.keydown(event as KeyboardEvent),
      },
    }),
    mute: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.toggle("muted", event),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.muted),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-on": state.muted ? "" : undefined,
      }),
    }),
    solo: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.toggle("soloed", event),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.soloed),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-on": state.soloed ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["setLevel", "setMuted", "setSoloed"],
  },
});

type DeskContextValue = {
  soloed: ReadonlySet<string>;
  report: (id: string, soloed: boolean) => void;
  leave: (id: string) => void;
};

const DeskContext = createContext<DeskContextValue | null>(null);

export type ChannelFaderGroupProps = ComponentProps<"div"> & {
  /** Localized label overrides; `desk` names the group when no `aria-label` is given. */
  labels?: Partial<typeof channelFaderMessages>;
};

/**
 * Lays several channel faders out side by side as a desk. While any channel
 * is soloed, every channel without solo is silenced, as on a console.
 */
export function ChannelFaderGroup({ labels, className, children, ...props }: ChannelFaderGroupProps) {
  const t = useMessages("channel-fader", channelFaderMessages, labels);
  const [soloed, setSoloed] = useState<ReadonlySet<string>>(() => new Set());
  const report = useCallback((id: string, on: boolean) => {
    setSoloed((current) => {
      if (current.has(id) === on) return current;
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  const leave = useCallback((id: string) => report(id, false), [report]);
  const value = useMemo(() => ({ soloed, report, leave }), [soloed, report, leave]);

  return (
    <DeskContext.Provider value={value}>
      {/* biome-ignore lint/a11y/useSemanticElements: a desk of channels is a group, not a fieldset form. */}
      <div
        role="group"
        aria-label={props["aria-labelledby"] ? undefined : t("desk")}
        {...props}
        data-solo-active={soloed.size > 0 ? "" : undefined}
        className={cn("flex max-w-full items-stretch gap-2 overflow-x-auto overscroll-x-contain pb-1", className)}
      >
        {children}
      </div>
    </DeskContext.Provider>
  );
}

/** Tells the desk whether this channel is soloed, as the strip shows it. */
function SoloReport({ id, soloed }: { id: string; soloed: boolean }) {
  const desk = useContext(DeskContext);
  // The desk's report and leave never change, so a solo elsewhere does not
  // make this strip leave and join again.
  const report = desk?.report;
  const leave = desk?.leave;
  useEffect(() => {
    report?.(id, soloed);
  }, [report, id, soloed]);
  useEffect(() => () => leave?.(id), [leave, id]);
  return null;
}

export type ChannelFaderProps = Omit<ComponentProps<"div">, "children" | "defaultValue"> & {
  /** Channel name shown under the strip; it names the strip, its fader, and its buttons. */
  name: string;
  /** Controlled level, in dB on the "db" scale. */
  level?: number;
  /** Initial uncontrolled level. Default: 0 dB on the "db" scale, else min */
  defaultLevel?: number;
  /** Controlled mute. */
  muted?: boolean;
  /** Initial uncontrolled mute. Default: false */
  defaultMuted?: boolean;
  /** Controlled solo. */
  soloed?: boolean;
  /** Initial uncontrolled solo. Default: false */
  defaultSoloed?: boolean;
  /** "db" shapes the travel like a console, with the bottom reading −∞; "linear" spreads it evenly. Default: "db" */
  scale?: ChannelFaderScale;
  /** Lowest level; on the "db" scale it reads −∞. Default: -60 on "db", 0 on "linear" */
  min?: number;
  /** Highest level. Default: 6 on "db", 100 on "linear" */
  max?: number;
  /** Arrow-key step and the grid every level lands on. Default: 0.5 on "db", 1 on "linear" */
  step?: number;
  /** Page Up and Page Down step. Default: 6 on "db", step × 10 on "linear" */
  largeStep?: number;
  /** Levels the fader clicks into while dragging. Default: [0] on "db", none on "linear" */
  detents?: readonly number[];
  /** Level a double-click returns to. Default: 0 dB (unity) on "db" when in range, else defaultLevel, else min */
  resetLevel?: number;
  /** Signal level from 0 to 1 (linear gain, 1 is 0 dBFS) for the meter beside the fader; leave it out to hide the meter. */
  meter?: number;
  /** Milliseconds the meter's peak marker holds before it falls. Default: 1200 */
  peakHoldMs?: number;
  /** Unit read after a "linear" value, such as "%". */
  unit?: string;
  /** Disables the fader and its buttons for people and agents. Default: false */
  disabled?: boolean;
  /** Plays a detent at unity and the ends, and a latch for mute and solo. Default: false */
  sound?: boolean;
  /** Called with each new level; cancel to refuse it. */
  onLevelChange?: (level: number, details: ChangeDetails<FaderReason>) => void;
  /** Called once when a drag ends, and after each key or reset. */
  onLevelCommit?: (level: number, details: CommitDetails) => void;
  /** Called when mute is pressed or set; cancel to refuse it. */
  onMutedChange?: (muted: boolean, details: ChangeDetails<FaderReason>) => void;
  /** Called when solo is pressed or set; cancel to refuse it. */
  onSoloedChange?: (soloed: boolean, details: ChangeDetails<FaderReason>) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof channelFaderMessages>;
};

/** Height of the fader's travel in px: a long throw, as on a desk. */
const THROW = 208;
/** Height of the cap in px; the track is this much taller than the travel. */
const CAP = 18;
/** dB marks along a console scale. */
const DB_MARKS = [6, 0, -5, -10, -20, -30, -40, -60];
const METER_SEGMENTS = 36;

/**
 * Vertical mixer strip: a long-throw fader on a console dB scale, a meter
 * with peak hold, mute and solo, and the channel's name. Inside a
 * `ChannelFaderGroup`, solo silences every other channel.
 */
export function ChannelFader({
  name,
  level,
  defaultLevel,
  muted,
  defaultMuted,
  soloed,
  defaultSoloed,
  scale = "db",
  min,
  max,
  step,
  largeStep,
  detents,
  resetLevel,
  meter,
  peakHoldMs = 1200,
  unit,
  disabled = false,
  sound = false,
  onLevelChange,
  onLevelCommit,
  onMutedChange,
  onSoloedChange,
  labels,
  className,
  ...props
}: ChannelFaderProps) {
  const t = useMessages("channel-fader", channelFaderMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const desk = useContext(DeskContext);
  const nameId = useId();
  const hintId = useId();
  const playDetent = useSound(detentSound, { enabled: sound });
  const playOn = useSound(toggleOnSound, { enabled: sound, volume: 0.7 });
  const playOff = useSound(toggleOffSound, { enabled: sound, volume: 0.7 });
  const db = scale !== "linear";

  // Solo only silences inside a desk; a lone strip has no others to silence.
  const deskId = useId();
  const silenced = Boolean(desk && desk.soloed.size > 0 && !desk.soloed.has(deskId));
  const range = rangeOf({ scale, min, max, step, detents });

  const format = (num: number) => {
    // The bottom of a dB fader is off; a fader with one value has no bottom.
    const off = db && range.max > range.min && num <= range.min;
    if (off) return t("silent");
    const text = new Intl.NumberFormat(locale, {
      minimumFractionDigits: db ? 1 : 0,
      maximumFractionDigits: Math.max(db ? 1 : 0, Math.min(20, decimalsOf(range.step))),
      signDisplay: db ? "exceptZero" : "auto",
    }).format(num);
    return text;
  };
  const spokenLevel = (num: number) => {
    if (db) return range.max > range.min && num <= range.min ? t("valueTextSilent") : t("valueTextDb", { value: format(num) });
    return unit ? `${t("valueText", { value: format(num) })} ${unit}` : t("valueText", { value: format(num) });
  };

  const handle = usePrimitive(faderPrimitive, {
    level,
    defaultLevel: level === undefined ? defaultLevel : undefined,
    muted,
    defaultMuted: muted === undefined ? defaultMuted : undefined,
    soloed,
    defaultSoloed: soloed === undefined ? defaultSoloed : undefined,
    silenced,
    scale,
    min,
    max,
    step,
    largeStep,
    detents,
    resetLevel,
    disabled,
    onLevelChange,
    onLevelCommit,
    onMutedChange,
    onSoloedChange,
    onDetent: playDetent,
    onLatch: (on: boolean) => (on ? playOn : playOff)(),
    valueText: spokenLevel,
  });

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      "aria-labelledby": nameId,
      className: cn(
        "group/strip relative flex w-[84px] shrink-0 flex-col items-center gap-3 rounded-xl border border-border bg-card px-1.5 pt-2.5 pb-3",
        "transition-[border-color,opacity] duration-200",
        "data-[soloed]:border-border-strong data-[disabled]:opacity-45",
        className,
      ),
      children: (state: {
        level: number;
        muted: boolean;
        soloed: boolean;
        silenced: boolean;
        min: number;
        max: number;
        disabled: boolean;
        dragging: boolean;
      }) => {
        const stateWords = [state.muted ? t("muted") : null, state.silenced ? t("silenced") : null].filter(Boolean).join(", ");
        const spoken = stateWords ? t("withState", { value: spokenLevel(state.level), state: stateWords }) : spokenLevel(state.level);
        const quiet = state.muted || state.silenced;
        return (
          <>
            {desk ? <SoloReport id={deskId} soloed={state.soloed} /> : null}
            <div className="flex items-center gap-1">
              <FaderToggle slotName="mute" label={`${t("mute")} ${name}`} short={t("muteShort")} />
              <FaderToggle slotName="solo" label={`${t("solo")} ${name}`} short={t("soloShort")} />
            </div>
            <FaderBody
              level={state.level}
              min={state.min}
              max={state.max}
              db={db}
              dragging={state.dragging}
              reduced={reduced}
              quiet={quiet}
              meter={meter}
              peakHoldMs={peakHoldMs}
              spoken={spoken}
              nameId={nameId}
              hintId={hintId}
              meterLabel={`${t("meter")} ${name}`}
              silentLabel={t("silent")}
              meterText={(peakDb) =>
                peakDb <= state.min ? t("meterTextSilent") : t("meterText", { value: format(Math.round(peakDb * 10) / 10) })
              }
            />
            <div className="flex w-full flex-col items-center gap-0.5">
              <span aria-hidden="true" className="text-sm font-medium tabular-nums text-foreground">
                {format(state.level)}
              </span>
              <span
                id={nameId}
                className={cn(
                  "max-w-full truncate text-sm text-foreground/80 transition-opacity duration-200",
                  quiet && "opacity-55",
                )}
              >
                {name}
              </span>
            </div>
            <span id={hintId} hidden>
              {t("hint")}
            </span>
          </>
        );
      },
    },
    "div",
  );
}

/** Mute or solo: a small latching circle, filled while on, with its letter. */
function FaderToggle({ slotName, label, short }: { slotName: "mute" | "solo"; label: string; short: string }) {
  return usePart(
    faderPrimitive,
    slotName,
    {},
    {
      "aria-label": label,
      className: cn(
        "inline-flex size-8 cursor-pointer items-center justify-center rounded-full font-mono text-xs font-semibold text-muted-foreground",
        CHIP,
        "transition-[background-color,color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:text-foreground active:scale-[0.94] motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[on]:border-foreground data-[on]:bg-foreground data-[on]:text-background",
        "aria-disabled:cursor-not-allowed aria-disabled:hover:border-border aria-disabled:hover:text-muted-foreground",
      ),
      children: <span aria-hidden="true">{short}</span>,
    },
    "button",
  );
}

type FaderBodyProps = {
  level: number;
  min: number;
  max: number;
  db: boolean;
  dragging: boolean;
  reduced: boolean;
  quiet: boolean;
  meter?: number;
  peakHoldMs: number;
  spoken: string;
  nameId: string;
  hintId: string;
  meterLabel: string;
  meterText: (peakDb: number) => string;
  silentLabel: string;
};

/** Scale, track, cap, and meter, all placed on the same taper so their marks line up. */
function FaderBody({
  level,
  min,
  max,
  db,
  dragging,
  reduced,
  quiet,
  meter,
  peakHoldMs,
  spoken,
  nameId,
  hintId,
  meterLabel,
  meterText,
  silentLabel,
}: FaderBodyProps) {
  const scale = db ? DB_SCALE : ("linear" as const);
  const at = (num: number) => (max > min ? fractionOf(num, { min, max }, scale) : 0);
  const target = at(level);
  // The cap glides on the slider spring for keys and agents, and follows the
  // finger exactly while dragging or under reduced motion.
  const position = useMotionValue(target);
  useEffect(() => {
    if (reduced || dragging) {
      position.jump(target);
      return;
    }
    const controls = animate(position, target, { type: "spring", ...SPRING_GLIDE });
    return () => controls.stop();
  }, [position, target, reduced, dragging]);
  const capY = useTransform(position, (fraction) => `${(1 - fraction) * THROW}px`);
  const fill = useTransform(position, (fraction) => `scaleY(${fraction})`);

  const marks = db
    ? DB_MARKS.filter((mark) => mark > min && mark <= max).concat(min)
    : [0, 0.25, 0.5, 0.75, 1].map((share) => min + (max - min) * share);

  return (
    <div className="relative flex items-stretch gap-1" style={{ height: THROW + 18 }}>
      {/* The scale: marks on the same taper as the travel. */}
      <div aria-hidden="true" className="relative w-5" style={{ marginTop: 9, height: THROW }}>
        {marks.map((mark) => (
          <span
            key={mark}
            className={cn(
              "absolute right-0 -translate-y-1/2 font-mono text-[10px] leading-none tabular-nums",
              mark === 0 && db ? "text-foreground" : "text-muted-foreground",
            )}
            style={{ top: (1 - at(mark)) * THROW }}
          >
            {db && mark <= min && max > min ? silentLabel : db && mark > 0 ? `+${mark}` : Math.round(mark)}
          </span>
        ))}
      </div>
      <TrackPart>
        <span aria-hidden="true" className="absolute inset-y-[9px] left-1/2 w-1 -translate-x-1/2 rounded-full bg-surface-3 shadow-inner">
          <motion.span
            className={cn(
              "absolute inset-0 origin-bottom rounded-full bg-fader-accent/70 transition-opacity duration-200",
              quiet && "opacity-35",
            )}
            style={{ transform: fill }}
          />
        </span>
        {/* Tick lines across the slot, level with the scale. */}
        {marks.map((mark) => (
          <span
            key={mark}
            aria-hidden="true"
            className={cn("absolute left-1.5 right-1.5 h-px", mark === 0 && db ? "bg-foreground/40" : "bg-foreground/12")}
            style={{ top: 9 + (1 - at(mark)) * THROW }}
          />
        ))}
        <motion.span className="absolute left-0 right-0 top-0 h-[18px]" style={{ y: capY }}>
          <CapPart spoken={spoken} nameId={nameId} hintId={hintId} />
        </motion.span>
      </TrackPart>
      {meter !== undefined ? (
        <FaderMeter meter={meter} min={min} max={max} at={at} db={db} quiet={quiet} holdMs={peakHoldMs} label={meterLabel} text={meterText} />
      ) : null}
    </div>
  );
}

function TrackPart({ children }: { children: ReactNode }) {
  return usePart(
    faderPrimitive,
    "track",
    {},
    {
      className: cn(
        "relative w-8 cursor-pointer touch-none select-none",
        "group-data-[disabled]/strip:cursor-not-allowed",
      ),
      children,
    },
    "div",
  );
}

/** The cap: a pill with a grip line, the slider people focus and drag. */
function CapPart({ spoken, nameId, hintId }: { spoken: string; nameId: string; hintId: string }) {
  return usePart(
    faderPrimitive,
    "cap",
    {},
    {
      "aria-labelledby": nameId,
      "aria-valuetext": spoken,
      "aria-describedby": hintId,
      className: cn(
        "group/cap relative mx-auto flex h-[18px] w-8 cursor-grab items-center justify-center rounded-full border border-border-strong bg-card shadow-md",
        "transition-[scale,box-shadow] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "data-[dragging]:cursor-grabbing data-[dragging]:scale-[1.06] motion-reduce:data-[dragging]:scale-100",
        "data-[pressed]:outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
      ),
      children: (
        <>
          {/* Grip ridges above and below the line, like a console cap. */}
          <span aria-hidden="true" className="absolute inset-x-2 top-[3px] h-px bg-foreground/15" />
          <span aria-hidden="true" className="absolute inset-x-2 bottom-[3px] h-px bg-foreground/15" />
          <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-foreground" />
        </>
      ),
    },
    "div",
  );
}

type FaderMeterProps = {
  meter: number;
  min: number;
  max: number;
  at: (num: number) => number;
  db: boolean;
  quiet: boolean;
  holdMs: number;
  label: string;
  text: (peakDb: number) => string;
};

/** Segmented meter beside the fader, on the same taper, with a held peak. */
function FaderMeter({ meter, min, max, at, db, quiet, holdMs, label, text }: FaderMeterProps) {
  const gain = Number.isFinite(meter) ? Math.max(0, meter) : 0;
  const toDb = (g: number) => (g <= 0 ? min : clamp(20 * Math.log10(g), min, max));
  // A linear fader reads its meter as a share of the range.
  const levelValue = db ? toDb(gain) : min + clamp(gain, 0, 1) * (max - min);
  const [peak, setPeak] = useState(levelValue);
  const peakAt = useRef(0);

  useEffect(() => {
    const now = performance.now();
    setPeak((held) => {
      if (levelValue >= held) {
        peakAt.current = now;
        return levelValue;
      }
      return now - peakAt.current > holdMs ? levelValue : held;
    });
  }, [levelValue, holdMs]);

  // A steady or silent signal sends no new level, so the held peak falls on its own timer.
  useEffect(() => {
    if (peak <= levelValue) return;
    const timer = setTimeout(() => setPeak(levelValue), Math.max(0, holdMs - (performance.now() - peakAt.current)));
    return () => clearTimeout(timer);
  }, [peak, levelValue, holdMs]);

  const lit = at(levelValue) * METER_SEGMENTS;
  const peakIndex = Math.min(METER_SEGMENTS - 1, Math.floor(at(peak) * METER_SEGMENTS - 0.001));
  const hotFrom = db && max > 0 ? Math.floor(at(0) * METER_SEGMENTS) : METER_SEGMENTS;

  return (
    // biome-ignore lint/a11y/useSemanticElements: a native <meter> cannot hold the segments drawn on the fader's taper.
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(levelValue * 10) / 10}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={text(peak)}
      className={cn("relative w-1.5 transition-opacity duration-200", quiet && "opacity-40")}
      style={{ marginTop: 9, height: THROW }}
    >
      <span aria-hidden="true" className="absolute inset-0 flex flex-col-reverse gap-px">
        {Array.from({ length: METER_SEGMENTS }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: segments are fixed positions.
            key={i}
            className={cn(
              "min-h-0 flex-1 rounded-[1px]",
              i < lit
                ? i >= hotFrom
                  ? "bg-foreground"
                  : "bg-foreground/60"
                : i === peakIndex && peak > min
                  ? "bg-foreground/90"
                  : i >= hotFrom
                    ? "bg-foreground/5 inset-ring inset-ring-foreground/35"
                    : "bg-foreground/10",
            )}
          />
        ))}
      </span>
    </div>
  );
}
