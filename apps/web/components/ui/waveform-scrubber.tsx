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
import { clamp, stepFromKey } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { type ComponentProps, type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { notchSound } from "@/lib/sounds/notch";
import { cn } from "@/lib/utils";

/** Default English labels for WaveformScrubber. */
export const waveformScrubberMessages = {
  name: "Clip",
  position: "Position",
  valueText: "{position} of {duration}",
  rangeStart: "Selection start",
  rangeEnd: "Selection end",
  selection: "Selection {start} to {end}",
  selectionShort: "{start} to {end}",
  clearRange: "Clear selection",
  marker: "{label}, {time}",
  hint: "Drag or click to seek. Arrow keys move by {step}, Page Up and Page Down by {largeStep}, Home and End go to the ends.",
  rangeHint: "Drag or use the arrow keys to move this end of the selection.",
  laneHint: "Drag along the strip above the waveform to select a part.",
  seconds: "{count} s",
};

/** A part of the clip, in seconds. */
export type WaveformRange = {
  /** Where the part begins, in seconds. */
  start: number;
  /** Where the part ends, in seconds. */
  end: number;
};

/** A named point in the clip that people and agents can jump to. */
export type WaveformMarker = {
  /** Stable key, also accepted by the agent's `seekToMarker`. */
  id: string;
  /** Where the marker sits, in seconds. */
  time: number;
  /** Name shown on the marker and read aloud, such as "Chorus". */
  label: string;
};

type ScrubReason = "track-press" | "drag" | "keyboard" | "marker" | "lane" | "clear" | "imperative";

type ScrubOptions = {
  position?: number;
  defaultPosition?: number;
  duration?: number;
  range?: WaveformRange | null;
  defaultRange?: WaveformRange | null;
  markers?: readonly WaveformMarker[];
  step?: number;
  largeStep?: number;
  minRange?: number;
  selectable?: boolean;
  disabled?: boolean;
  onPositionChange?: (position: number, details: ChangeDetails<ScrubReason>) => void;
  onPositionCommit?: (position: number, details: CommitDetails) => void;
  onRangeChange?: (range: WaveformRange | null, details: ChangeDetails<ScrubReason>) => void;
  onTick?: (kind: "notch" | "detent") => void;
};

const round = (seconds: number) => Math.round(seconds * 1000) / 1000;

/** Pixels between the waveform's edge and the start and end of its time axis (`inset-x-2`). */
const INSET = 8;

function timingOf(options: ScrubOptions) {
  const duration = Number.isFinite(options.duration) && (options.duration as number) > 0 ? (options.duration as number) : 0;
  const step = Number.isFinite(options.step) && (options.step as number) > 0 ? (options.step as number) : 1;
  const largeStep = Number.isFinite(options.largeStep) && (options.largeStep as number) > 0 ? (options.largeStep as number) : 10;
  const minRange = clamp(Number.isFinite(options.minRange) ? (options.minRange as number) : 0.1, 0, duration);
  return { duration, step, largeStep, minRange };
}

const settlePosition = (raw: number, options: ScrubOptions) =>
  round(clamp(Number.isFinite(raw) ? raw : 0, 0, timingOf(options).duration));

/** A range inside the clip, at least `minRange` long; null when the clip is empty. */
function settleRange(range: WaveformRange | null | undefined, options: ScrubOptions): WaveformRange | null {
  if (!range || !Number.isFinite(range.start) || !Number.isFinite(range.end)) return null;
  const { duration, minRange } = timingOf(options);
  if (duration <= 0) return null;
  const lo = Math.min(range.start, range.end);
  const hi = Math.max(range.start, range.end);
  const start = round(clamp(lo, 0, duration - minRange));
  const end = round(clamp(hi, start + minRange, duration));
  return { start, end };
}

function markersOf(options: ScrubOptions) {
  const { duration } = timingOf(options);
  return (options.markers ?? [])
    .filter((marker) => marker && Number.isFinite(marker.time) && marker.time >= 0 && marker.time <= duration)
    .map((marker) => ({ id: String(marker.id), label: String(marker.label), time: round(marker.time) }))
    .sort((a, b) => a.time - b.time);
}

const sameRange = (a: WaveformRange | null, b: WaveformRange | null) =>
  a === b || (a !== null && b !== null && a.start === b.start && a.end === b.end);

const waveformPrimitive = definePrimitive({
  name: "waveform-scrubber",
  options: {
    position: "number",
    defaultPosition: "number",
    duration: "number",
    range: "value",
    defaultRange: "value",
    markers: "value",
    step: "number",
    largeStep: "number",
    minRange: "number",
    selectable: "boolean",
    disabled: "boolean",
    onPositionChange: "callback",
    onPositionCommit: "callback",
    onRangeChange: "callback",
    onTick: "callback",
  },
  // What an agent reads: where the playhead is in seconds, how long the clip
  // is, the selected part, and the markers it can jump to.
  controlled: ["position", "duration", "range", "markers", "disabled"],
  commits: ["position"],
  state: (options: ScrubOptions) => ({
    position: settlePosition(options.position ?? options.defaultPosition ?? 0, options),
    duration: timingOf(options).duration,
    range: settleRange(options.range ?? options.defaultRange, options),
    markers: markersOf(options),
    disabled: Boolean(options.disabled),
    scrubbing: false,
    grabbing: null as "start" | "end" | null,
    // True while focus came from a press, so a mouse scrub shows no focus ring.
    pressed: false,
  }),
  sync: (options: ScrubOptions) => ({
    duration: timingOf(options).duration,
    markers: markersOf(options),
    disabled: Boolean(options.disabled),
    ...(options.position !== undefined ? { position: settlePosition(options.position, options) } : {}),
    ...(options.range !== undefined ? { range: settleRange(options.range, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const commit = createCommit(context);
    let stopDrag: (() => void) | undefined;
    // A tick plays once the scrubber shows the change it belongs to, so a
    // change the app cancels or never passes back stays silent.
    let expected: { position: number; kind: "notch" | "detent" } | null = null;
    const unsubscribe = context.store.subscribe(() => {
      if (expected && context.store.get().position === expected.position) {
        const { kind } = expected;
        expected = null;
        context.options().onTick?.(kind);
      }
    });
    context.onDestroy(() => {
      stopDrag?.();
      unsubscribe();
    });
    context.onOptions((options) => {
      const state = context.store.get();
      if (options.position === undefined) {
        const next = settlePosition(state.position, options);
        if (next !== state.position) context.store.set({ position: next });
      }
      if (options.range === undefined) {
        const next = settleRange(state.range, options);
        if (!sameRange(next, state.range)) context.store.set({ range: next });
      }
    });

    /** Whether a move from one time to another passes or lands on a marker. */
    const crossesMarker = (from: number, to: number) =>
      context.store.get().markers.some((marker) => (from < to ? marker.time > from && marker.time <= to : marker.time < from && marker.time >= to));

    const setPosition = (raw: number, reason: ScrubReason, event?: Event) => {
      const next = settlePosition(raw, context.options());
      const previous = context.store.get().position;
      if (next === previous) return true;
      const tick = reason === "imperative" ? null : crossesMarker(previous, next) ? "detent" : reason === "keyboard" ? "notch" : null;
      expected = tick ? { position: next, kind: tick } : null;
      const accepted = change("position", next, { reason, event });
      if (!accepted) expected = null;
      return accepted;
    };

    const setRange = (next: WaveformRange | null, reason: ScrubReason, event?: Event) => {
      const settled = next ? settleRange(next, context.options()) : null;
      if (sameRange(settled, context.store.get().range)) return true;
      return change("range", settled, { reason, event });
    };

    const moveEdge = (edge: "start" | "end", seconds: number, reason: ScrubReason, event?: Event) => {
      const range = context.store.get().range;
      if (!range) return false;
      const { duration, minRange } = timingOf(context.options());
      const next =
        edge === "start"
          ? { start: round(clamp(seconds, 0, range.end - minRange)), end: range.end }
          : { start: range.start, end: round(clamp(seconds, range.start + minRange, duration)) };
      if (sameRange(next, range)) return true;
      return change("range", next, { reason, event });
    };

    // The time axis runs INSET pixels in from each side, where the bars are drawn.
    const fractionAt = (x: number, el: HTMLElement) => {
      const box = el.getBoundingClientRect();
      return clamp((x - box.left - INSET) / Math.max(1, box.width - INSET * 2), 0, 1);
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("The waveform scrubber is disabled.");
    };

    const checkTime = (name: string, value: unknown) => {
      const { duration } = timingOf(context.options());
      if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${name} takes a number of seconds, not ${String(value)}.`);
      if (value < 0 || value > duration) throw new Error(`The clip runs from 0 to ${duration} seconds; ${name.toLowerCase()} ${value} is outside.`);
    };

    const seekTo = (seconds: number) => {
      const before = context.store.get().position;
      const wanted = settlePosition(seconds, context.options());
      if (wanted === before) return undefined;
      if (!setPosition(seconds, "imperative")) throw new Error(`The app kept the playhead at ${before} seconds; the seek was canceled.`);
      commit("position", context.store.get().position, { reason: "imperative" });
      // Controlled, the page may still show the old time: `false` has the agent
      // wait a moment for the app, and fails the step if nothing comes.
      return context.store.get().position === wanted ? undefined : false;
    };

    return {
      /** Moves the playhead to a time in seconds. */
      seek: (seconds: number) => {
        guard();
        checkTime("Seek", seconds);
        return seekTo(seconds);
      },
      /** Moves the playhead to a marker, named by its id or its label. */
      seekToMarker: (marker: string) => {
        guard();
        const { markers } = context.store.get();
        const wanted = String(marker).trim().toLowerCase();
        const found = markers.find((item) => item.id.toLowerCase() === wanted || item.label.toLowerCase() === wanted);
        if (!found) {
          throw new Error(
            markers.length ? `No marker "${String(marker)}". Markers: ${markers.map((item) => item.label).join(", ")}.` : "The clip has no markers.",
          );
        }
        return seekTo(found.time);
      },
      /** Selects a part of the clip, from start to end in seconds. */
      setRange: (start: number, end: number) => {
        guard();
        checkTime("Start", start);
        checkTime("End", end);
        const { minRange } = timingOf(context.options());
        if (end - start < minRange) throw new Error(`A selection runs forward and is at least ${minRange} seconds long; ${start} to ${end} is not.`);
        const next = { start: round(start), end: round(end) };
        const before = context.store.get().range;
        if (sameRange(next, before)) return undefined;
        if (!change("range", next, { reason: "imperative" })) {
          throw new Error(`The app kept ${before ? `the selection at ${before.start} to ${before.end} seconds` : "the clip without a selection"}; the change was canceled.`);
        }
        return sameRange(context.store.get().range, next) ? undefined : false;
      },
      /** Removes the selection. */
      clearRange: () => {
        guard();
        const before = context.store.get().range;
        if (!before) throw new Error("The clip has no selection to clear.");
        if (!change("range", null, { reason: "imperative" })) throw new Error("The app kept the selection; the change was canceled.");
        return context.store.get().range === null ? undefined : false;
      },
      clear: (event?: Event) => {
        if (context.options().disabled) return;
        setRange(null, "clear", event);
      },
      jump: (id: string, event?: Event) => {
        if (context.options().disabled) return;
        const found = context.store.get().markers.find((item) => item.id === id);
        if (found && found.time !== context.store.get().position && setPosition(found.time, "marker", event)) commit("position", context.store.get().position, { reason: "marker", event });
      },
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (event: KeyboardEvent) => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const move = stepFromKey(event, { orientation: "horizontal" });
        if (!move) return;
        event.preventDefault();
        const { duration, step, largeStep } = timingOf(context.options());
        const at = context.store.get().position;
        const size = move.size === "large" ? largeStep : step;
        const next = move.bound ? (move.bound === "min" ? 0 : duration) : at + move.direction * size;
        // A key at an end changes nothing, so nothing is committed.
        if (setPosition(next, "keyboard", event) && context.store.get().position !== at) {
          commit("position", context.store.get().position, { reason: "keyboard", event });
        }
      },
      edgeKeydown: (edge: "start" | "end", event: KeyboardEvent) => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const range = context.store.get().range;
        const move = stepFromKey(event, { orientation: "horizontal" });
        if (!range || !move) return;
        event.preventDefault();
        const { duration, step, largeStep } = timingOf(context.options());
        const size = move.size === "large" ? largeStep : step;
        const next = move.bound ? (move.bound === "min" ? 0 : duration) : range[edge] + move.direction * size;
        moveEdge(edge, next, "keyboard", event);
      },
      pointerdown: (event: PointerEvent, surface: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        stopDrag?.();
        context.store.set({ pressed: true });
        const start = context.store.get().position;
        const at = (x: number) => fractionAt(x, surface) * timingOf(context.options()).duration;
        // A mouse or pen seeks on press. A finger waits to see whether it
        // scrubs sideways or scrolls the page, so a swipe past the clip never
        // moves the playhead; a tap seeks as it lifts.
        const touch = event.pointerType === "touch";
        let started = !touch;
        if (!touch) {
          event.preventDefault();
          surface.focus({ preventScroll: true });
          setPosition(at(event.clientX), "track-press", event);
          context.store.set({ scrubbing: true });
        }
        stopDrag = bindDrag(surface, event, {
          threshold: touch ? dragThreshold : 0,
          cancelOnEscape: true,
          onStart: (moveEvent) => {
            if (started) return;
            // Up or down is the page's: stop following, and the browser scrolls.
            if (Math.abs(moveEvent.clientY - event.clientY) > Math.abs(moveEvent.clientX - event.clientX)) return false;
            started = true;
            surface.focus({ preventScroll: true });
            context.store.set({ scrubbing: true });
          },
          onMove: ({ x, event: moveEvent }) => {
            if (started) setPosition(at(x), "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ scrubbing: false });
            if (!started) {
              // A tap: seek where the finger lifted. A scroll took the pointer: change nothing.
              if (canceled || context.options().disabled) return;
              surface.focus({ preventScroll: true });
              if (setPosition(at(endEvent.clientX), "track-press", endEvent)) {
                commit("position", context.store.get().position, { reason: "track-press", event: endEvent });
              }
              return;
            }
            // Escape puts the playhead back; a pointer the browser took keeps where it got to.
            if (canceled && endEvent.type !== "pointercancel") setPosition(start, "drag", endEvent);
            commit("position", context.store.get().position, { reason: "drag", event: endEvent });
          },
        });
      },
      edgePointerdown: (edge: "start" | "end", event: PointerEvent, handle: HTMLElement, lane: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        const range = context.store.get().range;
        if (!range) return;
        event.preventDefault();
        event.stopPropagation();
        context.store.set({ pressed: true });
        handle.focus({ preventScroll: true });
        stopDrag?.();
        const before = range;
        // Keeps the offset between the finger and the edge, so the edge never jumps on press.
        const offset = range[edge] - fractionAt(event.clientX, lane) * timingOf(context.options()).duration;
        context.store.set({ grabbing: edge });
        stopDrag = bindDrag(lane, event, {
          threshold: 0,
          cancelOnEscape: true,
          onMove: ({ x, event: moveEvent }) => {
            moveEdge(edge, fractionAt(x, lane) * timingOf(context.options()).duration + offset, "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ grabbing: null });
            if (canceled && endEvent.type !== "pointercancel" && !sameRange(context.store.get().range, before)) {
              change("range", before, { reason: "drag", event: endEvent });
            }
          },
        });
      },
      lanePointerdown: (event: PointerEvent, lane: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled || !context.options().selectable) return;
        event.preventDefault();
        stopDrag?.();
        const before = context.store.get().range;
        const anchor = fractionAt(event.clientX, lane) * timingOf(context.options()).duration;
        let drew = false;
        stopDrag = bindDrag(lane, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            drew = true;
            context.store.set({ grabbing: "end" });
          },
          onMove: ({ x, event: moveEvent }) => {
            const { duration, minRange } = timingOf(context.options());
            const at = fractionAt(x, lane) * duration;
            // The part grows from where the press began, either way, and is never shorter than minRange.
            const lo = Math.min(anchor, at);
            const hi = Math.max(anchor, at, lo + minRange);
            setRange({ start: lo, end: hi }, "lane", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ grabbing: null });
            if (drew && canceled && endEvent.type !== "pointercancel") change("range", before, { reason: "lane", event: endEvent });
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
        "data-scrubbing": state.scrubbing ? "" : undefined,
      }),
    }),
    surface: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-valuenow": String(state.position),
        "aria-valuemin": "0",
        "aria-valuemax": String(state.duration),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-scrubbing": state.scrubbing ? "" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
        // Sideways belongs to the scrubber and up and down to the page, so a
        // finger can scroll past the clip without seeking.
        style: "touch-action:pan-y;user-select:none;-webkit-user-select:none",
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (el) api.pointerdown(event as PointerEvent, el as HTMLElement);
        },
        keydown: (event, { api }) => api.keydown(event as KeyboardEvent),
        focusout: (_event, { api }) => api.blur(),
      },
    }),
    lane: slot({
      attrs: () => ({ style: "touch-action:pan-y;user-select:none;-webkit-user-select:none" }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (el) api.lanePointerdown(event as PointerEvent, el as HTMLElement);
        },
      },
    }),
    rangeStart: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-valuenow": String(state.range?.start ?? 0),
        "aria-valuemin": "0",
        "aria-valuemax": String(state.range?.end ?? state.duration),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-grabbing": state.grabbing === "start" ? "" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
        style: "touch-action:none",
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          const lane = (el as HTMLElement | null)?.closest<HTMLElement>('[data-slot="waveform-scrubber-lane"]');
          if (el && lane) api.edgePointerdown("start", event as PointerEvent, el as HTMLElement, lane);
        },
        keydown: (event, { api }) => api.edgeKeydown("start", event as KeyboardEvent),
        focusout: (_event, { api }) => api.blur(),
      },
    }),
    rangeEnd: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-valuenow": String(state.range?.end ?? state.duration),
        "aria-valuemin": String(state.range?.start ?? 0),
        "aria-valuemax": String(state.duration),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-grabbing": state.grabbing === "end" ? "" : undefined,
        "data-pressed": state.pressed ? "" : undefined,
        style: "touch-action:none",
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          const lane = (el as HTMLElement | null)?.closest<HTMLElement>('[data-slot="waveform-scrubber-lane"]');
          if (el && lane) api.edgePointerdown("end", event as PointerEvent, el as HTMLElement, lane);
        },
        keydown: (event, { api }) => api.edgeKeydown("end", event as KeyboardEvent),
        focusout: (_event, { api }) => api.blur(),
      },
    }),
    clear: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.clear(event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined }),
    }),
    marker: slot<{ id: string }>({
      role: "button",
      focus: "native",
      props: { id: "string" },
      press: ({ api, props }, event) => api.jump(props.id, event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined }),
    }),
  }),
  agent: {
    actions: ["seek", "seekToMarker", "setRange", "clearRange"],
  },
});

type ScrubState = {
  pressed: boolean;
  position: number;
  duration: number;
  range: WaveformRange | null;
  markers: WaveformMarker[];
  disabled: boolean;
  scrubbing: boolean;
  grabbing: "start" | "end" | null;
};

/**
 * Peaks for the waveform from decoded audio: the loudest sample in each of
 * `count` equal slices, across every channel, from 0 to 1. Run it once per
 * clip, not per render; it reads every sample.
 */
export function peaksFromAudioBuffer(buffer: AudioBuffer, count = 2048): number[] {
  const slices = Math.max(1, Math.floor(count));
  const peaks = new Array<number>(slices).fill(0);
  const length = buffer.length;
  if (length === 0) return peaks;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let slice = 0; slice < slices; slice++) {
      const from = Math.floor((slice * length) / slices);
      const to = Math.max(from + 1, Math.floor(((slice + 1) * length) / slices));
      let peak = peaks[slice];
      for (let i = from; i < to; i++) {
        const sample = data[i] < 0 ? -data[i] : data[i];
        if (sample > peak) peak = sample;
      }
      peaks[slice] = Math.min(1, peak);
    }
  }
  return peaks;
}

export type WaveformScrubberProps = Omit<ComponentProps<"div">, "onChange" | "children"> & {
  /** Visible name of the clip; without one, `aria-label` or the default "Clip" names it. */
  label?: ReactNode;
  /** Loudness of the clip from start to end, each from 0 to 1, such as `peaksFromAudioBuffer(buffer)`. Any length; the scrubber fits it to its width. */
  peaks: ArrayLike<number>;
  /** Length of the clip, in seconds. */
  duration: number;
  /** Controlled playhead, in seconds. The app's clock moves it while playing. */
  position?: number;
  /** Initial uncontrolled playhead, in seconds. Default: 0 */
  defaultPosition?: number;
  /** Controlled selection, in seconds; null for none. */
  range?: WaveformRange | null;
  /** Initial uncontrolled selection, in seconds. Default: null */
  defaultRange?: WaveformRange | null;
  /** Lets people draw a selection on the strip above the waveform. A range passed in is always shown. Default: false */
  selectable?: boolean;
  /** Shortest selection, in seconds. Default: 0.1 */
  minRange?: number;
  /** Named points to jump to, shown as pins on the waveform. */
  markers?: readonly WaveformMarker[];
  /** Seconds an arrow key moves the playhead or a selection end. Default: 1 */
  step?: number;
  /** Seconds Page Up and Page Down move. Default: 10 */
  largeStep?: number;
  /** Scales the peaks so the loudest one fills the height, for quiet clips. Default: true */
  normalize?: boolean;
  /** Height of the waveform, in pixels. Default: 64 */
  height?: number;
  /** Formats a time for the readout, the tags, and screen readers. Default: minutes and seconds */
  formatTime?: (seconds: number) => string;
  /** Disables seeking and selecting, for people and agents. Default: false */
  disabled?: boolean;
  /** Plays a notch for each key step and a detent when a seek crosses a marker. Default: false */
  sound?: boolean;
  /** Called when a person or agent moves the playhead; cancel to refuse it. */
  onPositionChange?: (position: number, details: ChangeDetails<ScrubReason>) => void;
  /** Called when a scrub ends, or a click, key, marker or agent moved the playhead. */
  onPositionCommit?: (position: number, details: CommitDetails) => void;
  /** Called when the selection changes or is cleared; cancel to refuse it. */
  onRangeChange?: (range: WaveformRange | null, details: ChangeDetails<ScrubReason>) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof waveformScrubberMessages>;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Minutes and seconds, with hours for a long clip and tenths when asked. */
function clockOf(seconds: number, tenths = false) {
  const total = Math.max(0, seconds);
  const whole = Math.floor(total + 1e-6);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  const base = hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
  return tenths ? `${base}.${Math.min(9, Math.floor((total - whole) * 10 + 1e-6))}` : base;
}

/**
 * An audio clip as a waveform to seek in: drag or click anywhere, a played
 * and an unplayed part, the time under the pointer, an optional selection
 * with two handles, and markers to jump to. Drawn on a canvas at the
 * screen's density. The app owns the clock and playback.
 */
export function WaveformScrubber({
  label,
  peaks,
  duration,
  position,
  defaultPosition,
  range,
  defaultRange,
  selectable = false,
  minRange,
  markers,
  step = 1,
  largeStep = 10,
  normalize = true,
  height = 64,
  formatTime,
  disabled = false,
  sound = false,
  onPositionChange,
  onPositionCommit,
  onRangeChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: WaveformScrubberProps) {
  const t = useMessages("waveform-scrubber", waveformScrubberMessages, labels);
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const rangeHintId = useId();
  const playNotch = useSound(notchSound, { enabled: sound, volume: 0.8 });
  const playDetent = useSound(detentSound, { enabled: sound });
  const lastNotch = useRef(0);

  const handle = usePrimitive(waveformPrimitive, {
    position,
    defaultPosition: position === undefined ? defaultPosition : undefined,
    duration,
    range,
    defaultRange: range === undefined ? defaultRange : undefined,
    markers,
    step,
    largeStep,
    minRange,
    selectable,
    disabled,
    // Each change renders at once, so a commit right after it, and an agent's result, read what the app did with it.
    onPositionChange: onPositionChange && ((next, details) => flushSync(() => onPositionChange(next, details))),
    onPositionCommit,
    // The range has no commit, so only an agent's step renders it at once.
    onRangeChange: onRangeChange && ((next, details) => (details.reason === "imperative" ? flushSync(() => onRangeChange(next, details)) : onRangeChange(next, details))),
    onTick: (kind: "notch" | "detent") => {
      if (kind === "detent") {
        playDetent();
        return;
      }
      // Holding an arrow repeats fast; one notch every 40 ms stays a tick, not a buzz.
      const now = performance.now();
      if (now - lastNotch.current < 40) return;
      lastNotch.current = now;
      playNotch();
    },
  });

  const show = (seconds: number, tenths = false) => (formatTime ? formatTime(seconds) : clockOf(seconds, tenths));
  const amount = (seconds: number) => t("seconds", { count: seconds });

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...(label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? t("name") }),
      className: cn("group/wave flex w-full max-w-2xl min-w-0 flex-col gap-2", disabled && "opacity-45", className),
      children: (state: ScrubState) => (
        <>
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex min-w-0 items-baseline gap-2">
              {label ? (
                <span id={labelId} className="truncate text-sm font-medium text-foreground/80">
                  {label}
                </span>
              ) : null}
              <span aria-hidden="true" className="shrink-0 font-mono text-sm tabular-nums text-foreground">
                {show(state.position, true)}
                <span className="text-muted-foreground"> / {show(state.duration)}</span>
              </span>
            </div>
            {state.range ? (
              <SelectionChip
                text={t("selectionShort", { start: show(state.range.start), end: show(state.range.end) })}
                clearLabel={selectable ? t("clearRange") : null}
                spoken={t("selection", { start: show(state.range.start), end: show(state.range.end) })}
              />
            ) : null}
          </div>
          {state.duration > 0 && (selectable || state.range) ? (
            <SelectionLane
              state={state}
              selectable={selectable}
              startLabel={t("rangeStart")}
              endLabel={t("rangeEnd")}
              text={show}
              hintId={rangeHintId}
            />
          ) : null}
          <div className="relative">
            <WaveSurface
              state={state}
              peaks={peaks}
              normalize={normalize}
              height={height}
              reduced={reduced}
              label={t("position")}
              valueText={t("valueText", { position: show(state.position), duration: show(state.duration) })}
              hintId={hintId}
              tagFor={(seconds) => show(seconds, true)}
            />
            {state.markers.length > 0 && state.duration > 0 ? (
              <span className="pointer-events-none absolute inset-x-2 top-0 h-0">
                {state.markers.map((marker) => (
                  <MarkerPin
                    key={marker.id}
                    id={marker.id}
                    at={(marker.time / state.duration) * 100}
                    text={marker.label}
                    spoken={t("marker", { label: marker.label, time: show(marker.time) })}
                    on={Math.abs(state.position - marker.time) < 0.05}
                  />
                ))}
              </span>
            ) : null}
          </div>
          <span id={hintId} hidden>
            {t("hint", { step: amount(step), largeStep: amount(largeStep) })}
          </span>
          {state.duration > 0 && (selectable || state.range) ? (
            <span id={rangeHintId} hidden>
              {t("rangeHint")} {selectable ? t("laneHint") : ""}
            </span>
          ) : null}
        </>
      ),
    },
    "div",
  );
}

function SelectionChip({ text, clearLabel, spoken }: { text: string; clearLabel: string | null; spoken: string }) {
  return (
    <span className={cn("inline-flex h-7 max-w-full shrink-0 items-center gap-1 rounded-full bg-surface-2 pl-3 text-xs", clearLabel ? "pr-0.5" : "pr-3")}>
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" className="truncate font-mono tabular-nums text-foreground/85">
        {text}
      </span>
      {clearLabel ? <ClearButton label={clearLabel} /> : null}
    </span>
  );
}

function ClearButton({ label }: { label: string }) {
  return usePart(
    waveformPrimitive,
    "clear",
    {},
    {
      "aria-label": label,
      className: cn(
        "grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground",
        "transition-[background-color,color] duration-150 hover:bg-surface-3 hover:text-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-disabled:cursor-not-allowed",
      ),
      children: (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round">
          <path d="M4 4 L12 12 M12 4 L4 12" />
        </svg>
      ),
    },
    "button",
  );
}

/** The strip above the waveform: the selected part, its two ends, and room to draw a new one. */
function SelectionLane({
  state,
  selectable,
  startLabel,
  endLabel,
  text,
  hintId,
}: {
  state: ScrubState;
  selectable: boolean;
  startLabel: string;
  endLabel: string;
  text: (seconds: number) => string;
  hintId: string;
}) {
  const pct = (seconds: number) => (state.duration > 0 ? (clamp(seconds, 0, state.duration) / state.duration) * 100 : 0);
  const range = state.range;
  return usePart(
    waveformPrimitive,
    "lane",
    {},
    {
      className: cn(
        "relative h-6 rounded-full",
        selectable && "cursor-text bg-surface-2/60 group-data-[disabled]/wave:cursor-not-allowed",
      ),
      children: range ? (
        // The ends sit on the same axis as the bars, INSET pixels in from each side.
        <span className="absolute inset-y-0 inset-x-2 [container-type:inline-size]">
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 rounded-full bg-fader-accent/20"
            style={{ left: `${pct(range.start)}%`, right: `${100 - pct(range.end)}%` }}
          />
          <EdgeHandle edge="start" at={pct(range.start)} gap={pct(range.end) - pct(range.start)} label={startLabel} text={text(range.start)} hintId={hintId} />
          <EdgeHandle edge="end" at={pct(range.end)} gap={pct(range.end) - pct(range.start)} label={endLabel} text={text(range.end)} hintId={hintId} />
        </span>
      ) : null,
    },
    "div",
  );
}

function EdgeHandle({ edge, at, gap, label, text, hintId }: { edge: "start" | "end"; at: number; gap: number; label: string; text: string; hintId: string }) {
  // On a short selection the two would lie on top of each other, so each moves
  // out until they only touch. Its bracket stays on the edge. 1cqw is 1% of the axis.
  const out = `max(0px, 12px - ${gap / 2}cqw)`;
  return usePart(
    waveformPrimitive,
    edge === "start" ? "rangeStart" : "rangeEnd",
    {},
    {
      "aria-label": label,
      "aria-valuetext": text,
      "aria-describedby": hintId,
      style: { left: `calc(${at}% ${edge === "start" ? "-" : "+"} ${out})` },
      className: cn(
        "group/edge absolute top-0 grid h-6 w-6 -translate-x-1/2 cursor-ew-resize place-items-center rounded-full",
        "outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-ring",
        "group-data-[disabled]/wave:cursor-not-allowed",
      ),
      children: (
        <span
          aria-hidden="true"
          className={cn(
            "h-4 w-1.5 border-y-2 border-fader-accent/70 transition-[border-color,scale] duration-150",
            edge === "start" ? "rounded-l-sm border-l-2" : "rounded-r-sm border-r-2",
            "group-hover/edge:border-fader-accent group-data-[grabbing]/edge:border-fader-accent",
          )}
          style={{ transform: `translateX(calc(${edge === "start" ? "" : "-1 * "}(2px + ${out})))` }}
        />
      ),
    },
    "div",
  );
}

function MarkerPin({ id, at, text, spoken, on }: { id: string; at: number; text: string; spoken: string; on: boolean }) {
  return usePart(
    waveformPrimitive,
    "marker",
    { id },
    {
      "aria-label": spoken,
      style: { left: `${at}%` },
      className: cn(
        "group/pin pointer-events-auto absolute top-0 grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full",
        "focus-visible:outline-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed",
      ),
      children: (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5 rotate-45 rounded-[2px] border-2 border-background shadow-sm transition-[background-color,scale] duration-150",
              on ? "bg-fader-accent" : "bg-foreground/55 group-hover/pin:bg-foreground",
            )}
          />
          {/* The name sits above the pin while it is pointed at or focused, so a dense clip never fills with captions. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute bottom-full mb-0.5 whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 text-[11px] font-medium text-background opacity-0 shadow-sm",
              "translate-y-0.5 transition-[opacity,translate] duration-150",
              "group-hover/pin:translate-y-0 group-hover/pin:opacity-100 group-focus-visible/pin:translate-y-0 group-focus-visible/pin:opacity-100",
            )}
          >
            {text}
          </span>
        </>
      ),
    },
    "button",
  );
}

/** Width of one bar and the gap after it, in CSS pixels. */
const BAR = 2;
const GAP = 1;

type Layers = { key: string; bars: Float32Array; played: HTMLCanvasElement; rest: HTMLCanvasElement; preview: HTMLCanvasElement };

/**
 * The loudest peak in each bar's slice of the clip. One pass over the peaks
 * per width, so an hour of peaks costs once, not every frame.
 */
function barsOf(peaks: ArrayLike<number>, count: number, normalize: boolean) {
  const bars = new Float32Array(Math.max(0, count));
  const length = peaks.length;
  if (length === 0 || count <= 0) return bars;
  let loudest = 0;
  for (let bar = 0; bar < count; bar++) {
    const from = Math.floor((bar * length) / count);
    const to = Math.max(from + 1, Math.floor(((bar + 1) * length) / count));
    let peak = 0;
    for (let i = from; i < to && i < length; i++) {
      const value = Math.abs(Number(peaks[i]) || 0);
      if (value > peak) peak = value;
    }
    bars[bar] = Math.min(1, peak);
    if (bars[bar] > loudest) loudest = bars[bar];
  }
  if (normalize && loudest > 0 && loudest < 1) for (let bar = 0; bar < count; bar++) bars[bar] /= loudest;
  return bars;
}

/** One layer of bars in one colour, drawn once per size, peaks and theme. */
function paintLayer(bars: Float32Array, width: number, height: number, dpr: number, color: string, alpha: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  const pitch = (BAR + GAP) * dpr;
  const bar = Math.max(1, Math.round(BAR * dpr));
  const middle = height / 2;
  const room = middle - dpr;
  for (let i = 0; i < bars.length; i++) {
    // Every bar keeps a sliver, so silence reads as a line and not as a gap.
    const half = Math.max(dpr * 0.75, bars[i] * room);
    const x = Math.round(i * pitch);
    ctx.fillRect(x, Math.round(middle - half), bar, Math.max(1, Math.round(half * 2)));
  }
  return canvas;
}

function WaveSurface({
  state,
  peaks,
  normalize,
  height,
  reduced,
  label,
  valueText,
  hintId,
  tagFor,
}: {
  state: ScrubState;
  peaks: ArrayLike<number>;
  normalize: boolean;
  height: number;
  reduced: boolean;
  label: string;
  valueText: string;
  hintId: string;
  tagFor: (seconds: number) => string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layers = useRef<Layers | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0, dpr: 1 });
  const [hover, setHover] = useState<number | null>(null);
  const [theme, setTheme] = useState(0);
  const fraction = state.duration > 0 ? state.position / state.duration : 0;
  const bars = useMemo(
    () => barsOf(peaks, size.width > 0 ? Math.floor(size.width / size.dpr / (BAR + GAP)) : 0, normalize),
    [peaks, size.width, size.dpr, normalize],
  );

  // The canvas matches the screen's pixels: device-pixel sizes where the
  // browser reports them, and a new size when the page zooms or moves to
  // another screen.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = (entry?: ResizeObserverEntry) => {
      const dpr = window.devicePixelRatio || 1;
      const box = canvas.getBoundingClientRect();
      // The device-pixel size is exact where it agrees with the pixel ratio;
      // an emulated ratio can disagree, and then the ratio wins.
      const device = entry?.devicePixelContentBoxSize?.[0];
      const near = (a: number, b: number) => Math.abs(a - b) <= 2;
      const exact = device && near(device.inlineSize, box.width * dpr) && near(device.blockSize, box.height * dpr);
      const width = exact ? device.inlineSize : Math.round(box.width * dpr);
      const tall = exact ? device.blockSize : Math.round(box.height * dpr);
      setSize((old) => (old.width === width && old.height === tall && old.dpr === dpr ? old : { width, height: tall, dpr }));
    };
    const observer = new ResizeObserver((entries) => measure(entries[0]));
    try {
      observer.observe(canvas, { box: "device-pixel-content-box" });
    } catch {
      observer.observe(canvas);
    }
    let query: MediaQueryList | null = null;
    const onDensity = () => {
      measure();
      query?.removeEventListener("change", onDensity);
      query = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      query.addEventListener("change", onDensity);
    };
    onDensity();
    // The theme lives on the root element; a change repaints the bars in the new colours.
    const themeObserver = new MutationObserver(() => setTheme((n) => n + 1));
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => {
      observer.disconnect();
      themeObserver.disconnect();
      query?.removeEventListener("change", onDensity);
    };
  }, []);

  // Three layers are painted once per size, peaks and theme. Each frame then
  // copies them with a clip: played up to the playhead, a lighter preview up
  // to the pointer, the rest beyond. A frame costs three image copies however
  // long the clip is.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;
    if (canvas.width !== size.width) canvas.width = size.width;
    if (canvas.height !== size.height) canvas.height = size.height;
    const style = getComputedStyle(canvas);
    const playedColor = style.getPropertyValue("--wave-played").trim() || style.color;
    const restColor = style.color;
    const key = `${size.width}x${size.height}@${size.dpr}|${playedColor}|${restColor}|${theme}`;
    if (!layers.current || layers.current.key !== key || layers.current.bars !== bars) {
      layers.current = {
        key,
        bars,
        played: paintLayer(bars, size.width, size.height, size.dpr, playedColor, 1),
        rest: paintLayer(bars, size.width, size.height, size.dpr, restColor, 0.26),
        preview: paintLayer(bars, size.width, size.height, size.dpr, playedColor, 0.5),
      };
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height: tall } = size;
    const head = Math.round(fraction * width);
    const pointer = hover === null || state.duration <= 0 ? null : Math.round((hover / state.duration) * width);
    ctx.clearRect(0, 0, width, tall);
    const copy = (layer: HTMLCanvasElement, from: number, to: number) => {
      const a = Math.max(0, Math.min(width, from));
      const b = Math.max(0, Math.min(width, to));
      if (b > a) ctx.drawImage(layer, a, 0, b - a, tall, a, 0, b - a, tall);
    };
    // The pointer previews the seek: ahead of the playhead the bars it would
    // play light up halfway; behind it, the part it would undo dims halfway.
    const { played, preview, rest } = layers.current;
    if (pointer === null) {
      copy(played, 0, head);
      copy(rest, head, width);
    } else if (pointer >= head) {
      copy(played, 0, head);
      copy(preview, head, pointer);
      copy(rest, pointer, width);
    } else {
      copy(played, 0, pointer);
      copy(preview, pointer, head);
      copy(rest, head, width);
    }
  }, [bars, size, fraction, hover, state.duration, theme]);

  const pct = (seconds: number) => (state.duration > 0 ? (clamp(seconds, 0, state.duration) / state.duration) * 100 : 0);
  const shownTag = state.scrubbing ? state.position : hover;
  const range = state.range;

  return usePart(
    waveformPrimitive,
    "surface",
    {},
    {
      "aria-label": label,
      "aria-valuetext": valueText,
      "aria-describedby": hintId,
      onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "touch" || state.duration <= 0 || state.disabled) return;
        const box = event.currentTarget.getBoundingClientRect();
        setHover(clamp((event.clientX - box.left - INSET) / Math.max(1, box.width - INSET * 2), 0, 1) * state.duration);
      },
      onPointerLeave: () => setHover(null),
      className: cn(
        "group/surface relative w-full cursor-pointer rounded-xl border border-border bg-card shadow-xs",
        "transition-[border-color] duration-150 hover:border-border-strong data-[scrubbing]:border-border-strong",
        "outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
        "group-data-[disabled]/wave:cursor-not-allowed group-data-[disabled]/wave:hover:border-border",
      ),
      style: { height: height + 16 },
      children: (
        <>
          {range ? (
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 inset-x-2">
              <span
                className="absolute inset-y-0 bg-fader-accent/[0.07]"
                style={{ left: `${pct(range.start)}%`, right: `${100 - pct(range.end)}%` }}
              />
            </span>
          ) : null}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-2" style={{ height }}>
            <canvas ref={canvasRef} className="block size-full text-foreground [--wave-played:var(--fader-accent)]" />
          </span>
          {/* The playhead: a full-width layer moved by transform, so a frame never touches layout. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 inset-x-2 will-change-transform" style={{ transform: `translateX(${fraction * 100}%)` }}>
            <span
              className={cn(
                "absolute inset-y-1 left-0 w-0.5 -translate-x-1/2 rounded-full bg-fader-accent",
                "transition-[scale] duration-150",
                !reduced && "group-data-[scrubbing]/surface:scale-y-[1.06]",
              )}
            />
          </span>
          {shownTag !== null && state.duration > 0 ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 inset-x-2"
              style={{ transform: `translateX(${pct(shownTag)}%)` }}
              data-hover-tag=""
            >
              {state.scrubbing ? null : <span className="absolute inset-y-1 left-0 w-px -translate-x-1/2 bg-foreground/45" />}
              <span
                className={cn(
                  "absolute bottom-1 rounded-full bg-foreground px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-background shadow-sm",
                  // The tag leans into the clip near either end, so it never leaves the box.
                  pct(shownTag) > 85 ? "left-0 -translate-x-[calc(100%-8px)]" : pct(shownTag) < 15 ? "left-0 -translate-x-2" : "left-0 -translate-x-1/2",
                )}
              >
                {tagFor(shownTag)}
              </span>
            </span>
          ) : null}
        </>
      ),
    },
    "div",
  );
}
