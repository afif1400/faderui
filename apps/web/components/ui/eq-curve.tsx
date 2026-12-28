"use client";

import { bindDrag, type ChangeDetails, type CommitDetails, createChange, createCommit, definePrimitive } from "@ui-sdk/core";
import { clamp } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { type ComponentProps, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { notchSound } from "@/lib/sounds/notch";
import { cn } from "@/lib/utils";

/** Default English labels for EqCurve. */
export const eqCurveMessages = {
  name: "Equalizer",
  band: "Band {number}",
  bell: "Bell",
  lowShelf: "Low shelf",
  highShelf: "High shelf",
  lowCut: "Low cut",
  highCut: "High cut",
  hertz: "{value} Hz",
  kilohertz: "{value} kHz",
  decibels: "{value} dB",
  q: "Q {value}",
  valueText: "{type}, {frequency}, {gain}, {q}",
  valueTextCut: "{type}, {frequency}, {q}",
  bypassed: "{text}, bypassed",
  bands: "Bands",
  select: "{name}: {type}",
  type: "Band type",
  bypass: "Bypass",
  hint: "Left and Right change the frequency, Up and Down the gain, Page Up and Page Down the width, Q. Hold Shift for larger steps. Delete returns the gain to 0 dB. With a mouse, scroll on a focused band or drag it with Alt held to change its width; on a touch screen, hold a band and pinch with a second finger.",
};

/** How a band shapes the sound. */
export type EqBandType = "bell" | "lowShelf" | "highShelf" | "lowCut" | "highCut";

/** One band of the equalizer. */
export type EqBand = {
  /** Stable key, also accepted by the agent's `setBand`. */
  id: string;
  /** How the band shapes the sound. */
  type: EqBandType;
  /** Centre or corner frequency, in hertz. */
  frequency: number;
  /** Boost or cut in decibels; cut filters ignore it. */
  gain: number;
  /** Width: a higher Q is narrower, and on a cut filter it raises a resonant peak at the corner. */
  q: number;
  /** Leaves the band out of the response while keeping its settings. */
  bypass?: boolean;
  /** Name read aloud and shown in the band list. Default: "Band" and its number */
  label?: string;
};

const TYPES: readonly EqBandType[] = ["bell", "lowShelf", "highShelf", "lowCut", "highCut"];
const hasGain = (type: EqBandType) => type === "bell" || type === "lowShelf" || type === "highShelf";

/**
 * A band's biquad coefficients from the RBJ Audio EQ Cookbook, normalised so
 * a0 is 1: [b0, b1, b2, a1, a2]. The Q of a shelf is used directly, so 0.707
 * gives the cookbook's standard slope (S = 1).
 */
export function eqBiquad(band: Pick<EqBand, "type" | "frequency" | "gain" | "q">, sampleRate = 48000): [number, number, number, number, number] {
  const f0 = clamp(band.frequency, 1, sampleRate / 2 - 1);
  const w0 = (2 * Math.PI * f0) / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Math.max(1e-3, band.q));
  const A = 10 ** (band.gain / 40);
  const root = 2 * Math.sqrt(A) * alpha;
  let b0: number;
  let b1: number;
  let b2: number;
  let a0: number;
  let a1: number;
  let a2: number;
  switch (band.type) {
    case "lowShelf":
      b0 = A * (A + 1 - (A - 1) * cos + root);
      b1 = 2 * A * (A - 1 - (A + 1) * cos);
      b2 = A * (A + 1 - (A - 1) * cos - root);
      a0 = A + 1 + (A - 1) * cos + root;
      a1 = -2 * (A - 1 + (A + 1) * cos);
      a2 = A + 1 + (A - 1) * cos - root;
      break;
    case "highShelf":
      b0 = A * (A + 1 + (A - 1) * cos + root);
      b1 = -2 * A * (A - 1 + (A + 1) * cos);
      b2 = A * (A + 1 + (A - 1) * cos - root);
      a0 = A + 1 - (A - 1) * cos + root;
      a1 = 2 * (A - 1 - (A + 1) * cos);
      a2 = A + 1 - (A - 1) * cos - root;
      break;
    case "lowCut":
      b0 = (1 + cos) / 2;
      b1 = -(1 + cos);
      b2 = (1 + cos) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
      break;
    case "highCut":
      b0 = (1 - cos) / 2;
      b1 = 1 - cos;
      b2 = (1 - cos) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
      break;
    default:
      b0 = 1 + alpha * A;
      b1 = -2 * cos;
      b2 = 1 - alpha * A;
      a0 = 1 + alpha / A;
      a1 = -2 * cos;
      a2 = 1 - alpha / A;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/** The gain in decibels a biquad gives at one frequency: |H(e^jw)| on the unit circle. */
function magnitudeDb(c: readonly number[], frequency: number, sampleRate: number) {
  const w = (2 * Math.PI * frequency) / sampleRate;
  const cos1 = Math.cos(w);
  const sin1 = Math.sin(w);
  const cos2 = Math.cos(2 * w);
  const sin2 = Math.sin(2 * w);
  const nr = c[0] + c[1] * cos1 + c[2] * cos2;
  const ni = -(c[1] * sin1 + c[2] * sin2);
  const dr = 1 + c[3] * cos1 + c[4] * cos2;
  const di = -(c[3] * sin1 + c[4] * sin2);
  const ratio = (nr * nr + ni * ni) / Math.max(1e-30, dr * dr + di * di);
  return 10 * Math.log10(Math.max(1e-30, ratio));
}

/**
 * The combined response in decibels at each frequency: the sum of every band
 * that is not bypassed, as a chain of biquads gives it.
 */
export function eqResponse(bands: readonly Pick<EqBand, "type" | "frequency" | "gain" | "q" | "bypass">[], frequencies: readonly number[], sampleRate = 48000): number[] {
  const live = bands.filter((band) => !band.bypass).map((band) => eqBiquad(band, sampleRate));
  return frequencies.map((frequency) => live.reduce((sum, c) => sum + magnitudeDb(c, frequency, sampleRate), 0));
}

type EqReason = "drag" | "pinch" | "wheel" | "keyboard" | "reset" | "type" | "bypass" | "imperative";

type EqOptions = {
  value?: readonly EqBand[];
  defaultValue?: readonly EqBand[];
  minFrequency?: number;
  maxFrequency?: number;
  gainRange?: number;
  minQ?: number;
  maxQ?: number;
  disabled?: boolean;
  onValueChange?: (bands: EqBand[], details: ChangeDetails<EqReason>) => void;
  onValueCommit?: (bands: EqBand[], details: CommitDetails) => void;
  onTick?: (kind: "notch" | "detent") => void;
};

function limitsOf(options: EqOptions) {
  const minFrequency = Number.isFinite(options.minFrequency) && (options.minFrequency as number) > 0 ? (options.minFrequency as number) : 20;
  const maxFrequency = Math.max(minFrequency * 2, Number.isFinite(options.maxFrequency) ? (options.maxFrequency as number) : 20000);
  const gainRange = Number.isFinite(options.gainRange) && (options.gainRange as number) > 0 ? (options.gainRange as number) : 18;
  const minQ = Number.isFinite(options.minQ) && (options.minQ as number) > 0 ? (options.minQ as number) : 0.1;
  const maxQ = Math.max(minQ, Number.isFinite(options.maxQ) ? (options.maxQ as number) : 18);
  return { minFrequency, maxFrequency, gainRange, minQ, maxQ };
}

const roundTo = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;

function settleBand(band: EqBand, options: EqOptions, index: number): EqBand {
  const { minFrequency, maxFrequency, gainRange, minQ, maxQ } = limitsOf(options);
  const type = TYPES.includes(band?.type) ? band.type : "bell";
  const frequency = Number.isFinite(band?.frequency) ? band.frequency : 1000;
  const gain = Number.isFinite(band?.gain) ? band.gain : 0;
  const q = Number.isFinite(band?.q) ? band.q : 0.71;
  return {
    id: band?.id === undefined ? String(index + 1) : String(band.id),
    type,
    frequency: roundTo(clamp(frequency, minFrequency, maxFrequency), 1),
    gain: hasGain(type) ? roundTo(clamp(gain, -gainRange, gainRange), 1) : 0,
    q: roundTo(clamp(q, minQ, maxQ), 2),
    bypass: Boolean(band?.bypass),
    ...(band?.label ? { label: String(band.label) } : {}),
  };
}

const settleBands = (bands: readonly EqBand[] | undefined, options: EqOptions) => (bands ?? []).map((band, i) => settleBand(band, options, i));

const sameBand = (a: EqBand, b: EqBand) =>
  a.id === b.id && a.type === b.type && a.frequency === b.frequency && a.gain === b.gain && a.q === b.q && a.bypass === b.bypass && a.label === b.label;
const sameBands = (a: readonly EqBand[], b: readonly EqBand[]) => a.length === b.length && a.every((band, i) => sameBand(band, b[i]));

/** Pixels the axes sit in from the plot's edges, so a band at an end is still whole. */
const PAD_X = 16;
const PAD_Y = 14;
/** Decibels around 0 dB within which a dragged gain settles on 0. */
const ZERO_PULL = 0.35;

type Gesture = {
  id: string;
  touch: { x: number; y: number } | null;
  pinch: { pointerId: number; x: number; y: number; d0: number; q0: number; stop: () => void } | null;
};

const eqPrimitive = definePrimitive({
  name: "eq-curve",
  options: {
    value: "value",
    defaultValue: "value",
    minFrequency: "number",
    maxFrequency: "number",
    gainRange: "number",
    minQ: "number",
    maxQ: "number",
    disabled: "boolean",
    onValueChange: "callback",
    onValueCommit: "callback",
    onTick: "callback",
  },
  // What an agent reads: every band with its type, frequency in hertz, gain
  // in decibels, Q and bypass.
  controlled: ["value", "disabled"],
  commits: ["value"],
  state: (options: EqOptions) => {
    const value = settleBands(options.value ?? options.defaultValue, options);
    return {
      value,
      disabled: Boolean(options.disabled),
      minFrequency: limitsOf(options).minFrequency,
      maxFrequency: limitsOf(options).maxFrequency,
      selected: value[0]?.id ?? null,
      grabbing: null as string | null,
      pressed: false,
    };
  },
  sync: (options: EqOptions) => ({
    disabled: Boolean(options.disabled),
    minFrequency: limitsOf(options).minFrequency,
    maxFrequency: limitsOf(options).maxFrequency,
    ...(options.value !== undefined ? { value: settleBands(options.value, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const commitValue = createCommit(context);
    let stopDrag: (() => void) | undefined;
    let gesture: Gesture | null = null;
    // A tick plays once the curve shows the change it belongs to, so a
    // change the app cancels or never passes back stays silent.
    let expected: { bands: EqBand[]; kind: "notch" | "detent" } | null = null;
    const unsubscribe = context.store.subscribe(() => {
      if (expected && sameBands(context.store.get().value, expected.bands)) {
        const { kind } = expected;
        expected = null;
        context.options().onTick?.(kind);
      }
    });
    context.onDestroy(() => {
      stopDrag?.();
      gesture?.pinch?.stop();
      unsubscribe();
    });
    context.onOptions((options) => {
      const state = context.store.get();
      if (options.value === undefined) {
        const next = settleBands(state.value, options);
        if (!sameBands(next, state.value)) context.store.set({ value: next });
      }
      if (state.selected !== null && !context.store.get().value.some((band) => band.id === state.selected)) {
        context.store.set({ selected: context.store.get().value[0]?.id ?? null });
      }
    });

    const bandOf = (id: string) => context.store.get().value.find((band) => band.id === id);

    /** One change for one band; true when the equalizer took it. */
    const update = (id: string, patch: Partial<EqBand>, reason: EqReason, event?: Event, tick?: "notch" | "detent" | null) => {
      const { value } = context.store.get();
      const index = value.findIndex((band) => band.id === id);
      if (index < 0) return false;
      const settled = settleBand({ ...value[index], ...patch }, context.options(), index);
      if (sameBand(settled, value[index])) return true;
      const next = value.map((band, i) => (i === index ? settled : band));
      expected = tick && reason !== "imperative" ? { bands: next, kind: tick } : null;
      const accepted = change("value", next, { reason, event });
      if (!accepted) expected = null;
      return accepted;
    };

    const commit = (reason: EqReason, event?: Event) => commitValue("value", context.store.get().value, { reason, event });

    const select = (id: string) => {
      if (context.store.get().selected !== id && bandOf(id)) context.store.set({ selected: id });
    };

    const scale = (el: HTMLElement) => {
      // The inside of the plot's border, where the bands and the curve are drawn,
      // as it is on screen: a transform on a parent may have scaled it.
      const rect = el.getBoundingClientRect();
      const zoom = el.offsetWidth ? rect.width / el.offsetWidth : 1;
      const { minFrequency, maxFrequency, gainRange } = limitsOf(context.options());
      const lo = Math.log(minFrequency);
      const span = Math.log(maxFrequency) - lo;
      const left = rect.left + (el.clientLeft + PAD_X) * zoom;
      const top = rect.top + (el.clientTop + PAD_Y) * zoom;
      const width = Math.max(1, (el.clientWidth - PAD_X * 2) * zoom);
      const height = Math.max(1, (el.clientHeight - PAD_Y * 2) * zoom);
      return {
        x: (frequency: number) => left + ((Math.log(frequency) - lo) / span) * width,
        y: (gain: number) => top + (0.5 - gain / (2 * gainRange)) * height,
        frequency: (x: number) => Math.exp(lo + ((x - left) / width) * span),
        gain: (y: number) => (0.5 - (y - top) / height) * 2 * gainRange,
      };
    };

    /** Gain from a drag: settles on 0 dB when near it, and says whether it just arrived there. */
    const pulledGain = (raw: number, before: number, fine: boolean) => {
      const gain = !fine && Math.abs(raw) < ZERO_PULL ? 0 : raw;
      const arrived = gain === 0 && before !== 0;
      const crossed = Math.sign(gain) * Math.sign(before) < 0;
      return { gain, tick: arrived || crossed ? ("detent" as const) : null };
    };

    const qStep = (q: number, factor: number) => q * factor;

    const guard = () => {
      if (context.options().disabled) throw new Error("The equalizer is disabled.");
    };

    const findBand = (ref: unknown) => {
      const { value } = context.store.get();
      if (typeof ref === "number" && Number.isInteger(ref) && ref >= 1 && ref <= value.length) return value[ref - 1];
      const wanted = String(ref).trim().toLowerCase();
      const found = value.find((band, i) => band.id.toLowerCase() === wanted || band.label?.toLowerCase() === wanted || `band ${i + 1}` === wanted || String(i + 1) === wanted);
      if (!found) {
        throw new Error(
          value.length ? `No band "${String(ref)}". Bands: ${value.map((band, i) => `${i + 1} (${band.label ?? band.id})`).join(", ")}.` : "The equalizer has no bands.",
        );
      }
      return found;
    };

    const api = {
      /**
       * Changes one band, named by its id, its label or its number from 1:
       * any of type ("bell", "lowShelf", "highShelf", "lowCut", "highCut"),
       * frequency in hertz, gain in decibels, q, and bypass.
       */
      setBand: (band: string | number, changes: Partial<Pick<EqBand, "type" | "frequency" | "gain" | "q" | "bypass">>) => {
        guard();
        const found = findBand(band);
        if (!changes || typeof changes !== "object") throw new Error("setBand takes the band and an object of changes, like { frequency: 1200, gain: 3 }.");
        const { minFrequency, maxFrequency, gainRange, minQ, maxQ } = limitsOf(context.options());
        const patch: Partial<EqBand> = {};
        for (const key of Object.keys(changes)) {
          if (!["type", "frequency", "gain", "q", "bypass"].includes(key)) throw new Error(`A band has type, frequency, gain, q and bypass; not ${key}.`);
        }
        if (changes.type !== undefined) {
          if (!TYPES.includes(changes.type)) throw new Error(`A band type is one of ${TYPES.join(", ")}; not ${String(changes.type)}.`);
          patch.type = changes.type;
        }
        const type = patch.type ?? found.type;
        const numberIn = (name: string, raw: unknown, lo: number, hi: number, unit: string) => {
          if (typeof raw !== "number" || !Number.isFinite(raw)) throw new Error(`${name} takes a number${unit}, not ${String(raw)}.`);
          if (raw < lo || raw > hi) throw new Error(`${name} runs from ${lo} to ${hi}${unit}; ${raw} is outside.`);
          return raw;
        };
        if (changes.frequency !== undefined) patch.frequency = numberIn("Frequency", changes.frequency, minFrequency, maxFrequency, " Hz");
        if (changes.gain !== undefined) {
          if (!hasGain(type)) throw new Error(`A ${type === "lowCut" ? "low cut" : "high cut"} has no gain; change its frequency or q.`);
          patch.gain = numberIn("Gain", changes.gain, -gainRange, gainRange, " dB");
        }
        if (changes.q !== undefined) patch.q = numberIn("Q", changes.q, minQ, maxQ, "");
        if (changes.bypass !== undefined) {
          if (typeof changes.bypass !== "boolean") throw new Error(`Bypass takes true or false, not ${String(changes.bypass)}.`);
          patch.bypass = changes.bypass;
        }
        const before = found;
        if (!update(found.id, patch, "imperative")) {
          throw new Error(`The app kept ${before.label ?? `band ${before.id}`} as it was; the change was canceled.`);
        }
        commit("imperative");
        // Controlled, the page may still show the old one: `false` has the agent
        // wait a moment for the app, and fails the step if nothing comes.
        const { value } = context.store.get();
        const index = value.findIndex((item) => item.id === found.id);
        return index >= 0 && sameBand(value[index], settleBand({ ...found, ...patch }, context.options(), index)) ? undefined : false;
      },
      select,
      selected: () => context.store.get().selected,
      setType: (type: EqBandType, event?: Event) => {
        const id = context.store.get().selected;
        if (context.options().disabled || !id) return;
        if (update(id, { type }, "type", event, "detent")) commit("type", event);
      },
      toggleBypass: (event?: Event) => {
        const id = context.store.get().selected;
        const band = id ? bandOf(id) : undefined;
        if (context.options().disabled || !band) return;
        if (update(band.id, { bypass: !band.bypass }, "bypass", event, "detent")) commit("bypass", event);
      },
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (id: string, event: KeyboardEvent) => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
        const band = bandOf(id);
        if (context.options().disabled || !band) return;
        const { minFrequency, maxFrequency } = limitsOf(context.options());
        const size = event.shiftKey ? "large" : event.altKey ? "small" : "step";
        const octave = { small: 1 / 48, step: 1 / 12, large: 1 / 3 }[size];
        const db = { small: 0.1, step: 0.5, large: 3 }[size];
        let patch: Partial<EqBand> | null = null;
        switch (event.key) {
          case "ArrowRight":
            patch = { frequency: band.frequency * 2 ** octave };
            break;
          case "ArrowLeft":
            patch = { frequency: band.frequency / 2 ** octave };
            break;
          case "ArrowUp":
          case "ArrowDown":
            event.preventDefault();
            if (!hasGain(band.type)) return;
            patch = { gain: band.gain + (event.key === "ArrowUp" ? db : -db) };
            break;
          case "PageUp":
            patch = { q: qStep(band.q, event.shiftKey ? 2 : 1.25) };
            break;
          case "PageDown":
            patch = { q: qStep(band.q, event.shiftKey ? 0.5 : 0.8) };
            break;
          case "Home":
            patch = { frequency: minFrequency };
            break;
          case "End":
            patch = { frequency: maxFrequency };
            break;
          case "Delete":
          case "Backspace":
            if (!hasGain(band.type)) return;
            patch = { gain: 0 };
            break;
          default:
            return;
        }
        event.preventDefault();
        const next = settleBand({ ...band, ...patch }, context.options(), 0);
        const tick = next.gain === 0 && band.gain !== 0 ? "detent" : "notch";
        if (update(id, patch, "keyboard", event, tick)) commit("keyboard", event);
      },
      wheel: (event: WheelEvent, plot: HTMLElement) => {
        if (context.options().disabled) return;
        const active = plot.ownerDocument.activeElement as HTMLElement | null;
        const focusedId = active && plot.contains(active) ? active.getAttribute("data-band") : null;
        // A trackpad pinch arrives as a wheel with Ctrl; it changes the
        // selected band's width wherever the pointer is over the plot. A plain
        // wheel only does so with the pointer on the focused band, so a page
        // scrolls past freely, also right after a press on a band.
        const overId = event.target instanceof Element ? event.target.closest("[data-band]")?.getAttribute("data-band") : null;
        const id = event.ctrlKey ? context.store.get().selected : overId === focusedId ? focusedId : null;
        const band = id ? bandOf(id) : undefined;
        if (!band) return;
        event.preventDefault();
        const pixels = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
        // Spreading the fingers widens the band; a wheel turned up narrows it.
        const factor = event.ctrlKey ? Math.exp(pixels * 0.012) : 2 ** (-pixels / 240);
        if (update(band.id, { q: band.q * factor }, event.ctrlKey ? "pinch" : "wheel", event)) commit(event.ctrlKey ? "pinch" : "wheel", event);
      },
      reset: (id: string, event?: Event) => {
        const band = bandOf(id);
        if (context.options().disabled || !band || !hasGain(band.type)) return;
        if (update(id, { gain: 0 }, "reset", event, "detent")) commit("reset", event);
      },
      pointerdown: (id: string, event: PointerEvent, handle: HTMLElement) => {
        // A second finger, even on another band, pinches the band the first one holds.
        if (event.pointerType === "touch" && gesture?.touch) {
          event.stopPropagation();
          api.plotPointerdown(event);
          return;
        }
        if (event.button !== 0 || context.options().disabled) return;
        const plot = handle.closest<HTMLElement>('[data-slot="eq-curve-plot"]');
        const band = bandOf(id);
        if (!plot || !band) return;
        event.preventDefault();
        event.stopPropagation();
        stopDrag?.();
        gesture?.pinch?.stop();
        select(id);
        context.store.set({ pressed: true, grabbing: id });
        handle.focus({ preventScroll: true });
        const s = scale(plot);
        // The band keeps its distance from the pointer, so it never jumps on press.
        let anchor = { x: event.clientX, y: event.clientY, frequency: band.frequency, gain: band.gain, q: band.q, fine: event.shiftKey, alt: event.altKey };
        gesture = { id, touch: event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null, pinch: null };
        stopDrag = bindDrag(handle, event, {
          threshold: 0,
          cancelOnEscape: true,
          onMove: ({ x, y, event: moveEvent }) => {
            const current = bandOf(id);
            if (!current || !gesture) return;
            if (gesture.touch) gesture.touch = { x, y };
            // Two fingers: the second one's distance from the first sets the width.
            if (gesture.pinch) {
              const d = Math.hypot(gesture.pinch.x - x, gesture.pinch.y - y);
              update(id, { q: (gesture.pinch.q0 * gesture.pinch.d0) / Math.max(8, d) }, "pinch", moveEvent);
              return;
            }
            const fine = moveEvent.shiftKey;
            const alt = moveEvent.altKey;
            // Changing a modifier mid-drag starts the new mode from where the band is.
            if (fine !== anchor.fine || alt !== anchor.alt) anchor = { x, y, frequency: current.frequency, gain: current.gain, q: current.q, fine, alt };
            const k = fine ? 0.2 : 1;
            const dx = (x - anchor.x) * k;
            const dy = (y - anchor.y) * k;
            if (alt) {
              // Alt turns a vertical drag into width: up narrows, down widens.
              update(id, { q: anchor.q * 2 ** (-dy / 60) }, "drag", moveEvent);
              return;
            }
            const frequency = s.frequency(s.x(anchor.frequency) + dx);
            if (!hasGain(current.type)) {
              update(id, { frequency }, "drag", moveEvent);
              return;
            }
            const pulled = pulledGain(s.gain(s.y(anchor.gain) + dy), current.gain, fine);
            update(id, { frequency, gain: pulled.gain }, "drag", moveEvent, pulled.tick);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            gesture?.pinch?.stop();
            gesture = null;
            context.store.set({ grabbing: null });
            if (canceled && endEvent.type !== "pointercancel") {
              update(id, { frequency: band.frequency, gain: band.gain, q: band.q }, "drag", endEvent);
            }
            commit("drag", endEvent);
          },
        });
      },
      plotPointerdown: (event: PointerEvent) => {
        // A second finger while one holds a band pinches that band's width.
        if (event.pointerType !== "touch" || !gesture?.touch || gesture.pinch || context.options().disabled) return;
        const band = bandOf(gesture.id);
        if (!band) return;
        event.preventDefault();
        const doc = (event.target as HTMLElement).ownerDocument;
        const pointerId = event.pointerId;
        const onMove = (move: PointerEvent) => {
          if (move.pointerId !== pointerId || !gesture?.pinch || !gesture.touch) return;
          gesture.pinch.x = move.clientX;
          gesture.pinch.y = move.clientY;
          const d = Math.hypot(move.clientX - gesture.touch.x, move.clientY - gesture.touch.y);
          update(gesture.id, { q: (gesture.pinch.q0 * gesture.pinch.d0) / Math.max(8, d) }, "pinch", move);
        };
        const onUp = (up: PointerEvent) => {
          if (up.pointerId !== pointerId) return;
          stop();
          commit("pinch", up);
        };
        const stop = () => {
          doc.removeEventListener("pointermove", onMove);
          doc.removeEventListener("pointerup", onUp);
          doc.removeEventListener("pointercancel", onUp);
          if (gesture?.pinch?.pointerId === pointerId) gesture.pinch = null;
        };
        doc.addEventListener("pointermove", onMove);
        doc.addEventListener("pointerup", onUp);
        doc.addEventListener("pointercancel", onUp);
        const d0 = Math.max(8, Math.hypot(event.clientX - gesture.touch.x, event.clientY - gesture.touch.y));
        gesture.pinch = { pointerId, x: event.clientX, y: event.clientY, d0, q0: band.q, stop };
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
    plot: slot({
      // Up and down on the plot scroll the page; bands take every touch themselves.
      attrs: () => ({ style: "touch-action:pan-y;user-select:none;-webkit-user-select:none" }),
      on: {
        pointerdown: (event, { api }) => api.plotPointerdown(event as PointerEvent),
      },
      bind: (el, part) => {
        const onWheel = (event: WheelEvent) => part.api.wheel(event, el);
        el.addEventListener("wheel", onWheel, { passive: false });
        return () => el.removeEventListener("wheel", onWheel);
      },
    }),
    handle: slot<{ id: string }>({
      role: "slider",
      focus: "tab-stop",
      props: { id: "string" },
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Delete", "Backspace"],
      attrs: (state, { props }) => {
        const band = state.value.find((item) => item.id === props.id);
        return {
          tabindex: "0",
          "aria-valuenow": String(band?.frequency ?? state.minFrequency),
          "aria-valuemin": String(state.minFrequency),
          "aria-valuemax": String(state.maxFrequency),
          "aria-disabled": state.disabled ? "true" : undefined,
          "data-band": props.id,
          "data-selected": state.selected === props.id ? "" : undefined,
          "data-grabbing": state.grabbing === props.id ? "" : undefined,
          "data-bypass": band?.bypass ? "" : undefined,
          "data-pressed": state.pressed ? "" : undefined,
          style: "touch-action:none",
        };
      },
      on: {
        focus: (_event, { api, props }) => api.select(props.id),
        focusout: (_event, { api }) => api.blur(),
        keydown: (event, { api, props }) => api.keydown(props.id, event as KeyboardEvent),
        dblclick: (event, { api, props }) => api.reset(props.id, event),
        pointerdown: (event, { api, props, el }) => {
          if (el) api.pointerdown(props.id, event as PointerEvent, el as HTMLElement);
        },
      },
    }),
    chip: slot<{ id: string }>({
      role: "button",
      focus: "native",
      props: { id: "string" },
      press: ({ api, props, el }) => {
        api.select(props.id);
        // Selecting a band from the list hands focus to it on the plot, on top of any band it hides under.
        const root = (el as HTMLElement | null)?.closest('[data-slot="eq-curve"]');
        root?.querySelector<HTMLElement>(`[data-slot="eq-curve-handle"][data-band="${CSS.escape(props.id)}"]`)?.focus({ preventScroll: true });
      },
      attrs: (state, { props }) => ({
        type: "button",
        "aria-pressed": String(state.selected === props.id),
        "data-selected": state.selected === props.id ? "" : undefined,
        "data-bypass": state.value.find((band) => band.id === props.id)?.bypass ? "" : undefined,
      }),
    }),
    typeOption: slot<{ value: string }>({
      role: "button",
      focus: "native",
      // A part is keyed by its value, so each type button is its own part.
      props: { value: "string" },
      press: ({ api, props }, event) => api.setType(props.value as EqBandType, event),
      attrs: (state, { props }) => {
        const band = state.value.find((item) => item.id === state.selected);
        return {
          type: "button",
          "aria-pressed": String(band?.type === props.value),
          "aria-disabled": state.disabled ? "true" : undefined,
          "data-on": band?.type === props.value ? "" : undefined,
        };
      },
    }),
    bypass: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.toggleBypass(event),
      attrs: (state) => {
        const band = state.value.find((item) => item.id === state.selected);
        return {
          type: "button",
          "aria-pressed": String(Boolean(band?.bypass)),
          "aria-disabled": state.disabled ? "true" : undefined,
          "data-on": band?.bypass ? "" : undefined,
        };
      },
    }),
  }),
  agent: {
    actions: ["setBand"],
  },
});

type EqState = {
  value: EqBand[];
  disabled: boolean;
  minFrequency: number;
  maxFrequency: number;
  selected: string | null;
  grabbing: string | null;
  pressed: boolean;
};

export type EqCurveProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible name of the equalizer; without one, `aria-label` or the default "Equalizer" names it. */
  label?: ReactNode;
  /** Controlled bands. */
  value?: readonly EqBand[];
  /** Initial uncontrolled bands. */
  defaultValue?: readonly EqBand[];
  /** Lowest frequency on the plot, in hertz. Default: 20 */
  minFrequency?: number;
  /** Highest frequency on the plot, in hertz. Default: 20000 */
  maxFrequency?: number;
  /** Decibels above and below 0 that the plot shows and a gain can reach. Default: 18 */
  gainRange?: number;
  /** Smallest Q, the widest band. Default: 0.1 */
  minQ?: number;
  /** Largest Q, the narrowest band. Default: 18 */
  maxQ?: number;
  /** Sample rate the response is worked out for, in hertz; use your AudioContext's. Default: 48000 */
  sampleRate?: number;
  /** An AnalyserNode whose live spectrum is drawn behind the curve. */
  analyser?: AnalyserNode | null;
  /** Height of the plot, in pixels. Default: 240 */
  height?: number;
  /** Disables every change, for people and agents. Default: false */
  disabled?: boolean;
  /** Plays a notch for each key step and a detent when a gain lands on 0 dB or a band's type or bypass changes. Default: false */
  sound?: boolean;
  /** Called with every band after each change; cancel to refuse it. */
  onValueChange?: (bands: EqBand[], details: ChangeDetails<EqReason>) => void;
  /** Called when a drag or pinch ends, and after each key, wheel step, reset, type, bypass or agent change. */
  onValueCommit?: (bands: EqBand[], details: CommitDetails) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof eqCurveMessages>;
};

/** Grid lines on the frequency axis: 1, 2 and 5 of each decade, the decades stronger. */
const GRID = [20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 20000];
const LABELLED = [50, 100, 200, 500, 1000, 2000, 5000, 10000];

/**
 * A parametric equalizer drawn as its frequency response: drag a band
 * sideways for frequency and up and down for gain, change its width by wheel,
 * pinch or Alt-drag, pick from five band types, bypass a band, and see the
 * combined curve worked out from the same biquads that would filter the
 * sound, over an optional live spectrum.
 */
export function EqCurve({
  label,
  value,
  defaultValue,
  minFrequency,
  maxFrequency,
  gainRange,
  minQ,
  maxQ,
  sampleRate = 48000,
  analyser,
  height = 240,
  disabled = false,
  sound = false,
  onValueChange,
  onValueCommit,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: EqCurveProps) {
  const t = useMessages("eq-curve", eqCurveMessages, labels);
  const { locale } = useLocale();
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const playNotch = useSound(notchSound, { enabled: sound, volume: 0.8 });
  const playDetent = useSound(detentSound, { enabled: sound });
  const lastNotch = useRef(0);

  const handle = usePrimitive(eqPrimitive, {
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    minFrequency,
    maxFrequency,
    gainRange,
    minQ,
    maxQ,
    disabled,
    // Each change renders at once, so a commit right after it, and an agent's result, read what the app did with it.
    onValueChange: onValueChange && ((next, details) => flushSync(() => onValueChange(next, details))),
    onValueCommit,
    onTick: (kind: "notch" | "detent") => {
      if (kind === "detent") {
        playDetent();
        return;
      }
      // A held key repeats fast; one notch every 40 ms stays a tick.
      const now = performance.now();
      if (now - lastNotch.current < 40) return;
      lastNotch.current = now;
      playNotch();
    },
  });

  const number = (num: number, digits: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(num);
  const hz = (frequency: number) =>
    frequency >= 1000 ? t("kilohertz", { value: number(frequency / 1000, frequency >= 10000 ? 1 : 2) }) : t("hertz", { value: number(frequency, frequency < 100 ? 1 : 0) });
  const db = (gain: number) => t("decibels", { value: `${gain > 0 ? "+" : ""}${number(gain, 1)}` });
  const q = (width: number) => t("q", { value: number(width, 2) });
  const typeName = (type: EqBandType) => t(type);
  const nameOf = (band: EqBand, index: number) => band.label ?? t("band", { number: index + 1 });
  const spoken = (band: EqBand) => {
    const text = hasGain(band.type)
      ? t("valueText", { type: typeName(band.type), frequency: hz(band.frequency), gain: db(band.gain), q: q(band.q) })
      : t("valueTextCut", { type: typeName(band.type), frequency: hz(band.frequency), q: q(band.q) });
    return band.bypass ? t("bypassed", { text }) : text;
  };
  const limits = limitsOf({ minFrequency, maxFrequency, gainRange, minQ, maxQ });

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...(label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? t("name") }),
      className: cn("group/eq flex w-full max-w-2xl min-w-0 flex-col gap-3", disabled && "opacity-45", className),
      children: (state: EqState) => {
        const selectedIndex = state.value.findIndex((band) => band.id === state.selected);
        const selected = selectedIndex >= 0 ? state.value[selectedIndex] : null;
        return (
          <>
            {label ? (
              <span id={labelId} className="truncate text-sm font-medium text-foreground/80">
                {label}
              </span>
            ) : null}
            <Plot
              state={state}
              limits={limits}
              sampleRate={sampleRate}
              analyser={analyser ?? null}
              height={height}
              reduced={reduced}
              hintId={hintId}
              nameOf={nameOf}
              spoken={spoken}
              tag={(band) => (hasGain(band.type) ? `${hz(band.frequency)} · ${db(band.gain)} · ${q(band.q)}` : `${hz(band.frequency)} · ${q(band.q)}`)}
              gridLabel={(frequency) => (frequency >= 1000 ? `${number(frequency / 1000, 0)}k` : number(frequency, 0))}
            />
            {state.value.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                {/* biome-ignore lint/a11y/useSemanticElements: a row of band buttons is a group, not a fieldset form. */}
                <div role="group" aria-label={t("bands")} className="flex flex-wrap items-center gap-1">
                  {state.value.map((band, i) => (
                    <BandChip key={band.id} id={band.id} index={i} label={t("select", { name: nameOf(band, i), type: typeName(band.type) })} />
                  ))}
                </div>
                {selected ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {/* biome-ignore lint/a11y/useSemanticElements: a row of type buttons is a group, not a fieldset form. */}
                    <div role="group" aria-label={t("type")} className="inline-flex h-8 items-center gap-0.5 rounded-full bg-surface-2 p-0.5">
                      {TYPES.map((type) => (
                        <TypeOption key={type} type={type} label={typeName(type)} />
                      ))}
                    </div>
                    <BypassButton label={t("bypass")} />
                  </div>
                ) : null}
              </div>
            ) : null}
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

function BandChip({ id, index, label }: { id: string; index: number; label: string }) {
  return usePart(
    eqPrimitive,
    "chip",
    { id },
    {
      "aria-label": label,
      className: cn(
        "inline-grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-background font-mono text-xs font-medium tabular-nums text-foreground/75",
        "transition-[background-color,color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:text-foreground active:scale-[0.94] motion-reduce:active:scale-100",
        "data-[selected]:border-fader-accent data-[selected]:bg-fader-accent data-[selected]:text-fader-accent-foreground",
        "data-[bypass]:line-through data-[bypass]:decoration-2",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      ),
      children: index + 1,
    },
    "button",
  );
}

function TypeOption({ type, label }: { type: EqBandType; label: string }) {
  return usePart(
    eqPrimitive,
    "typeOption",
    { value: type },
    {
      "aria-label": label,
      className: cn(
        "grid h-7 w-9 cursor-pointer place-items-center rounded-full text-foreground/65",
        "transition-[background-color,color] duration-150 hover:text-foreground",
        "data-[on]:bg-background data-[on]:text-foreground data-[on]:shadow-xs",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-disabled:cursor-not-allowed",
      ),
      children: <TypeGlyph type={type} />,
    },
    "button",
  );
}

/** A small drawing of each band type's shape. */
function TypeGlyph({ type }: { type: EqBandType }) {
  const d = {
    bell: "M2 11 C6 11 7 4 10 4 C13 4 14 11 18 11",
    lowShelf: "M2 5 C6 5 7 5 9 8 C11 11 13 11 18 11",
    highShelf: "M2 11 C7 11 9 11 11 8 C13 5 14 5 18 5",
    lowCut: "M3 15 C5 9 7 6 10 6 L18 6",
    highCut: "M2 6 L10 6 C13 6 15 9 17 15",
  }[type];
  return (
    <svg aria-hidden="true" viewBox="0 0 20 16" className="h-4 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
      <path d={d} />
    </svg>
  );
}

function BypassButton({ label }: { label: string }) {
  return usePart(
    eqPrimitive,
    "bypass",
    {},
    {
      className: cn(
        "inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3.5 text-xs font-medium text-foreground/80",
        "transition-[background-color,color,border-color] duration-150 hover:border-border-strong hover:text-foreground",
        "data-[on]:border-foreground data-[on]:bg-foreground data-[on]:text-background",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed",
      ),
      children: (
        <>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {label}
        </>
      ),
    },
    "button",
  );
}

type Limits = ReturnType<typeof limitsOf>;

function Plot({
  state,
  limits,
  sampleRate,
  analyser,
  height,
  reduced,
  hintId,
  nameOf,
  spoken,
  tag,
  gridLabel,
}: {
  state: EqState;
  limits: Limits;
  sampleRate: number;
  analyser: AnalyserNode | null;
  height: number;
  reduced: boolean;
  hintId: string;
  nameOf: (band: EqBand, index: number) => string;
  spoken: (band: EqBand) => string;
  tag: (band: EqBand) => string;
  gridLabel: (frequency: number) => string;
}) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    // Its size on the page, not on screen, so a scaled parent doesn't scale the curve twice.
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = box;
      setSize((was) => (was.width === width && was.height === height ? was : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const width = size.width;
  // What is drawn uses the inside of the border, which is where the bands sit.
  const drawHeight = size.height || height;
  const { minFrequency, maxFrequency, gainRange } = limits;
  const lo = Math.log(minFrequency);
  const span = Math.log(maxFrequency) - lo;
  const innerW = Math.max(1, width - PAD_X * 2);
  const innerH = Math.max(1, drawHeight - PAD_Y * 2);
  const xOf = (frequency: number) => PAD_X + ((Math.log(frequency) - lo) / span) * innerW;
  const yOf = (gain: number) => PAD_Y + (0.5 - clamp(gain, -gainRange * 1.2, gainRange * 1.2) / (2 * gainRange)) * innerH;

  // One point every two pixels across the plot, at least 64 and at most 640.
  const frequencies = useMemo(() => {
    // The curve runs edge to edge, past the axis ends into the padding, so it never stops short.
    const count = clamp(Math.round((innerW + PAD_X * 2) / 2), 64, 640);
    const from = -PAD_X / innerW;
    const to = 1 + PAD_X / innerW;
    return Array.from({ length: count + 1 }, (_, i) => Math.exp(lo + (from + (i / count) * (to - from)) * span));
  }, [innerW, lo, span]);
  const combined = useMemo(() => eqResponse(state.value, frequencies, sampleRate), [state.value, frequencies, sampleRate]);
  const selected = state.value.find((band) => band.id === state.selected) ?? null;
  const own = useMemo(() => (selected && !selected.bypass ? eqResponse([selected], frequencies, sampleRate) : null), [selected, frequencies, sampleRate]);

  const line = (values: readonly number[]) =>
    values.map((gain, i) => `${i === 0 ? "M" : "L"}${xOf(frequencies[i]).toFixed(1)} ${yOf(gain).toFixed(1)}`).join("");
  const zero = yOf(0);
  const area = (values: readonly number[]) =>
    `${line(values)}L${xOf(frequencies[frequencies.length - 1]).toFixed(1)} ${zero.toFixed(1)}L${xOf(frequencies[0]).toFixed(1)} ${zero.toFixed(1)}Z`;
  // A cut filter's band sits on the curve at its corner; the others sit at their gain.
  const handleShare = (band: EqBand) => {
    const gain = hasGain(band.type) ? band.gain : eqResponse(state.value, [band.frequency], sampleRate)[0];
    return clamp(0.5 - gain / (2 * gainRange), 0, 1);
  };
  const gains = [gainRange, gainRange / 2, 0, -gainRange / 2, -gainRange].map((g) => roundTo(g, 1));
  const grid = GRID.filter((f) => f > minFrequency && f < maxFrequency);
  // Labels thin out on a narrow plot, keeping the decades.
  const labelled = LABELLED.filter((f) => f > minFrequency && f < maxFrequency && (innerW > 420 || [100, 1000, 10000].includes(f)));

  return usePart(
    eqPrimitive,
    "plot",
    {},
    {
      className: cn(
        "relative w-full overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        "transition-[border-color] duration-150 hover:border-border-strong",
      ),
      style: { height },
      children: (
        <>
          <span ref={boxRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {analyser && width > 0 ? <Spectrum analyser={analyser} width={width} height={drawHeight} limits={limits} /> : null}
            {width > 0 ? (
              <svg aria-hidden="true" width={width} height={drawHeight} viewBox={`0 0 ${width} ${drawHeight}`} className="absolute inset-0 overflow-visible">
                {grid.map((f) => (
                  <line
                    key={f}
                    x1={xOf(f)}
                    x2={xOf(f)}
                    y1={0}
                    y2={drawHeight}
                    className={[100, 1000, 10000].includes(f) ? "stroke-foreground/14" : "stroke-foreground/6"}
                    strokeWidth={1}
                    shapeRendering="crispEdges"
                  />
                ))}
                {gains.map((g) => (
                  <line key={g} x1={0} x2={width} y1={yOf(g)} y2={yOf(g)} className={g === 0 ? "stroke-foreground/22" : "stroke-foreground/7"} strokeWidth={1} shapeRendering="crispEdges" />
                ))}
                {labelled.map((f) => (
                  <text key={f} x={xOf(f) + 4} y={drawHeight - 6} className="fill-muted-foreground font-mono text-[10px] tabular-nums">
                    {gridLabel(f)}
                  </text>
                ))}
                {gains
                  .filter((g) => g !== 0)
                  .map((g) => (
                    <text key={g} x={6} y={yOf(g) - 4} className="fill-muted-foreground font-mono text-[10px] tabular-nums">
                      {g > 0 ? `+${g}` : g}
                    </text>
                  ))}
                {/* The selected band's own share, shaded from 0 dB: what this one band does inside the whole. */}
                {/* A faint line marks the selected band's frequency down the whole plot. */}
                {selected ? (
                  <line
                    x1={xOf(selected.frequency)}
                    x2={xOf(selected.frequency)}
                    y1={0}
                    y2={drawHeight}
                    className={selected.bypass ? "stroke-foreground/12" : "stroke-foreground/25"}
                    strokeWidth={1}
                    strokeDasharray="2 3"
                  />
                ) : null}
                {own ? <path d={area(own)} className="fill-fader-accent/12" /> : null}
                {own ? <path d={line(own)} fill="none" className="stroke-fader-accent/45" strokeWidth={1} strokeDasharray="3 3" /> : null}
                <path d={line(combined)} fill="none" className="stroke-foreground" strokeWidth={2} strokeLinejoin="round" />
              </svg>
            ) : null}
          </span>
          {/* Bands sit by share of the plot, so they are in place before it is measured and in the server's HTML. */}
          {state.value.map((band, i) => (
            <BandHandle
              key={band.id}
              band={band}
              number={i + 1}
              x={(Math.log(band.frequency) - lo) / span}
              y={handleShare(band)}
              name={nameOf(band, i)}
              spoken={spoken(band)}
              tag={tag(band)}
              hintId={hintId}
              selected={state.selected === band.id}
              grabbing={state.grabbing === band.id}
              reduced={reduced}
            />
          ))}
        </>
      ),
    },
    "div",
  );
}

function BandHandle({
  band,
  number,
  x,
  y,
  name,
  spoken,
  tag,
  hintId,
  selected,
  grabbing,
  reduced,
}: {
  band: EqBand;
  number: number;
  x: number;
  y: number;
  name: string;
  spoken: string;
  tag: string;
  hintId: string;
  selected: boolean;
  grabbing: boolean;
  reduced: boolean;
}) {
  return usePart(
    eqPrimitive,
    "handle",
    { id: band.id },
    {
      "aria-label": name,
      "aria-valuetext": spoken,
      "aria-describedby": hintId,
      style: {
        left: `calc(${PAD_X}px + ${(x * 100).toFixed(3)}% - ${(x * PAD_X * 2).toFixed(2)}px)`,
        top: `calc(${PAD_Y}px + ${(y * 100).toFixed(3)}% - ${(y * PAD_Y * 2).toFixed(2)}px)`,
        zIndex: grabbing ? 4 : selected ? 3 : 1,
      },
      className: cn(
        "group/band absolute -mt-4 -ml-4 grid size-8 cursor-grab place-items-center rounded-full outline-none",
        "data-[grabbing]:cursor-grabbing group-data-[disabled]/eq:cursor-not-allowed",
        "[&:focus-visible:not([data-pressed])>span:first-child]:outline-2 [&:focus-visible:not([data-pressed])>span:first-child]:outline-offset-2 [&:focus-visible:not([data-pressed])>span:first-child]:outline-ring",
      ),
      children: (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "grid size-5 place-items-center rounded-full border-2 font-mono text-[10px] font-semibold tabular-nums shadow-sm",
              "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              // The selected band is filled with a soft halo; the others are rings, so it stands out in either theme.
              band.bypass
                ? "border-dashed border-foreground/45 bg-card text-foreground/55"
                : selected
                  ? "border-fader-accent bg-fader-accent text-fader-accent-foreground ring-4 ring-fader-accent/15"
                  : "border-foreground/70 bg-card text-foreground group-hover/band:border-foreground",
              grabbing && !reduced && "scale-125",
            )}
          >
            {number}
          </span>
          {/* While a band is held or focused, a tag beside it reads its values. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-background shadow-sm",
              "opacity-0 transition-opacity duration-150 group-focus-visible/band:opacity-100 group-data-[grabbing]/band:opacity-100",
              // The tag sits on the side with room.
              x > 0.68 ? "right-full mr-1" : "left-full ml-1",
            )}
          >
            {tag}
          </span>
        </>
      ),
    },
    "div",
  );
}

/** The live spectrum behind the curve, from an AnalyserNode the app passes, on a canvas at the screen's density. */
function Spectrum({ analyser, width, height, limits }: { analyser: AnalyserNode; width: number; height: number; limits: Limits }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const data = new Float32Array(analyser.frequencyBinCount);
    const binHz = analyser.context.sampleRate / analyser.fftSize;
    const lo = Math.log(limits.minFrequency);
    const span = Math.log(limits.maxFrequency) - lo;
    const innerW = width - PAD_X * 2;
    const columns = Math.max(2, Math.round(innerW / 2));
    const color = getComputedStyle(canvas).color;
    let frame = 0;
    const draw = () => {
      analyser.getFloatFrequencyData(data);
      const floor = analyser.minDecibels;
      const room = analyser.maxDecibels - floor;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.moveTo(PAD_X, height);
      for (let c = 0; c <= columns; c++) {
        // Each column takes the loudest bin it covers, so high bins do not alias into spikes.
        const f0 = Math.exp(lo + (c / columns) * span);
        const f1 = Math.exp(lo + ((c + 1) / columns) * span);
        let level = -Infinity;
        for (let bin = Math.floor(f0 / binHz); bin <= Math.max(Math.floor(f0 / binHz), Math.floor(f1 / binHz)) && bin < data.length; bin++) {
          if (data[bin] > level) level = data[bin];
        }
        const share = Number.isFinite(level) ? clamp((level - floor) / room, 0, 1) : 0;
        ctx.lineTo(PAD_X + (c / columns) * innerW, height - share * height * 0.9);
      }
      ctx.lineTo(PAD_X + innerW, height);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.09;
      ctx.fill();
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [analyser, width, height, limits.minFrequency, limits.maxFrequency]);
  return <canvas ref={canvasRef} className="absolute inset-0 text-foreground" style={{ width, height }} />;
}
