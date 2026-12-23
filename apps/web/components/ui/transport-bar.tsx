"use client";

import {
  bindDrag,
  type ChangeDetails,
  type CommitDetails,
  createChange,
  createCommit,
  definePrimitive,
} from "@ui-sdk/core";
import { clamp, stepFromKey } from "@ui-sdk/core/number";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { motion } from "motion/react";
import { type ComponentProps, type ReactNode, useId, useMemo, useRef } from "react";
import { flushSync } from "react-dom";
import { SPRING_SWAP } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { toggleOffSound } from "@/lib/sounds/toggle-off";
import { toggleOnSound } from "@/lib/sounds/toggle-on";
import { cn } from "@/lib/utils";

/** Default English labels for TransportBar. */
export const transportBarMessages = {
  name: "Transport",
  play: "Play",
  pause: "Pause",
  stop: "Stop",
  record: "Record",
  loop: "Loop",
  skipBack: "Skip back a bar",
  skipForward: "Skip forward a bar",
  timeline: "Position",
  loopStart: "Loop start",
  loopEnd: "Loop end",
  showBars: "Show bars and beats",
  showTime: "Show time",
  recordingTag: "REC",
  barBeat: "Bar {bar}, beat {beat}",
  bars: "{count} bars",
  valueText: "{position} of {duration}",
  valueTextRecording: "{position} of {duration}, recording",
  hint: "Drag or use the arrow keys to move the playhead. Page Up and Page Down skip a bar. Space plays or pauses.",
  loopHint: "Drag or use the arrow keys to move this end of the loop. Hold Shift while dragging to leave the beat grid.",
};

/** How the position reads: minutes and seconds, or bars and beats. */
export type TransportDisplay = "time" | "bars";

/** A loop between two positions, in seconds. */
export type TransportLoopRange = {
  /** Where the loop begins, in seconds. */
  start: number;
  /** Where the loop ends and jumps back, in seconds. */
  end: number;
};

type TransportReason = "press" | "drag" | "track-press" | "keyboard" | "skip" | "stop" | "imperative";
type Latch = "playing" | "recording" | "looping";

type TransportOptions = {
  position?: number;
  defaultPosition?: number;
  duration?: number;
  playing?: boolean;
  defaultPlaying?: boolean;
  recording?: boolean;
  defaultRecording?: boolean;
  looping?: boolean;
  defaultLooping?: boolean;
  loopRange?: TransportLoopRange;
  defaultLoopRange?: TransportLoopRange;
  display?: string;
  defaultDisplay?: string;
  tempo?: number;
  beatsPerBar?: number;
  allowAgentRecording?: boolean;
  disabled?: boolean;
  onPositionChange?: (position: number, details: ChangeDetails<TransportReason>) => void;
  onPositionCommit?: (position: number, details: CommitDetails) => void;
  onPlayingChange?: (playing: boolean, details: ChangeDetails<TransportReason>) => void;
  onRecordingChange?: (recording: boolean, details: ChangeDetails<TransportReason>) => void;
  onLoopingChange?: (looping: boolean, details: ChangeDetails<TransportReason>) => void;
  onLoopRangeChange?: (range: TransportLoopRange, details: ChangeDetails<TransportReason>) => void;
  onDisplayChange?: (display: TransportDisplay, details: ChangeDetails<TransportReason>) => void;
  onLatch?: (on: boolean) => void;
  onSkip?: () => void;
};

const ROUND = 1000;
const round = (seconds: number) => Math.round(seconds * ROUND) / ROUND;

function timingOf(options: TransportOptions) {
  const duration = Number.isFinite(options.duration) && (options.duration as number) > 0 ? (options.duration as number) : 0;
  const tempo = Number.isFinite(options.tempo) && (options.tempo as number) > 0 ? (options.tempo as number) : 120;
  const beatsPerBar = Number.isFinite(options.beatsPerBar) && (options.beatsPerBar as number) >= 1 ? Math.round(options.beatsPerBar as number) : 4;
  const beat = 60 / tempo;
  return { duration, tempo, beatsPerBar, beat, bar: beat * beatsPerBar };
}

const settlePosition = (raw: number, options: TransportOptions) => round(clamp(Number.isFinite(raw) ? raw : 0, 0, timingOf(options).duration));

/** A loop inside the song, at least one beat long when the song allows it. */
function settleRange(range: TransportLoopRange | undefined, options: TransportOptions): TransportLoopRange | null {
  if (!range) return null;
  const { duration, beat } = timingOf(options);
  if (duration <= 0) return null;
  const gap = Math.min(beat, duration);
  const start = round(clamp(range.start, 0, duration - gap));
  const end = round(clamp(range.end, start + gap, duration));
  return { start, end };
}

/** The next grid line past a position, or the one before it. */
function gridStep(position: number, size: number, direction: 1 | -1) {
  const at = position / size;
  const line = direction > 0 ? Math.floor(at + 1e-6) + 1 : Math.ceil(at - 1e-6) - 1;
  return round(line * size);
}

const sameRange = (a: TransportLoopRange | null, b: TransportLoopRange | null) =>
  a === b || (a !== null && b !== null && a.start === b.start && a.end === b.end);

const transportPrimitive = definePrimitive({
  name: "transport-bar",
  options: {
    position: "number",
    defaultPosition: "number",
    duration: "number",
    playing: "boolean",
    defaultPlaying: "boolean",
    recording: "boolean",
    defaultRecording: "boolean",
    looping: "boolean",
    defaultLooping: "boolean",
    loopRange: "value",
    defaultLoopRange: "value",
    display: "string",
    defaultDisplay: "string",
    tempo: "number",
    beatsPerBar: "number",
    allowAgentRecording: "boolean",
    disabled: "boolean",
    onPositionChange: "callback",
    onPositionCommit: "callback",
    onPlayingChange: "callback",
    onRecordingChange: "callback",
    onLoopingChange: "callback",
    onLoopRangeChange: "callback",
    onDisplayChange: "callback",
    onLatch: "callback",
    onSkip: "callback",
  },
  // What an agent reads: where the song is, what the transport is doing, the
  // loop, and whether it may start a recording.
  controlled: ["playing", "recording", "looping", "position", "duration", "loopRange", "display", "agentCanRecord", "disabled"],
  commits: ["position"],
  state: (options: TransportOptions) => ({
    position: settlePosition(options.position ?? options.defaultPosition ?? 0, options),
    duration: timingOf(options).duration,
    playing: Boolean(options.playing ?? options.defaultPlaying),
    recording: Boolean(options.recording ?? options.defaultRecording),
    looping: Boolean(options.looping ?? options.defaultLooping),
    loopRange: settleRange(options.loopRange ?? options.defaultLoopRange, options),
    display: ((options.display ?? options.defaultDisplay) === "bars" ? "bars" : "time") as TransportDisplay,
    agentCanRecord: Boolean(options.allowAgentRecording),
    disabled: Boolean(options.disabled),
    scrubbing: false,
    grabbing: null as "start" | "end" | null,
  }),
  sync: (options: TransportOptions) => ({
    duration: timingOf(options).duration,
    agentCanRecord: Boolean(options.allowAgentRecording),
    disabled: Boolean(options.disabled),
    ...(options.position !== undefined ? { position: settlePosition(options.position, options) } : {}),
    ...(options.playing !== undefined ? { playing: options.playing } : {}),
    ...(options.recording !== undefined ? { recording: options.recording } : {}),
    ...(options.looping !== undefined ? { looping: options.looping } : {}),
    ...(options.loopRange !== undefined ? { loopRange: settleRange(options.loopRange, options) } : {}),
    ...(options.display !== undefined ? { display: (options.display === "bars" ? "bars" : "time") as TransportDisplay } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const commit = createCommit(context);
    let stopDrag: (() => void) | undefined;
    // A latch sounds, and a skip ticks, only once the bar shows the change, so
    // a change the app cancels or never passes back stays silent.
    let expectedLatch: { key: Latch; value: boolean } | null = null;
    let expectedSkip: number | null = null;
    const unsubscribe = context.store.subscribe(() => {
      const state = context.store.get();
      if (expectedLatch && state[expectedLatch.key] === expectedLatch.value) {
        const { value } = expectedLatch;
        expectedLatch = null;
        context.options().onLatch?.(value);
      }
      if (expectedSkip !== null && state.position === expectedSkip) {
        expectedSkip = null;
        context.options().onSkip?.();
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
      if (options.loopRange === undefined) {
        const next = settleRange(state.loopRange ?? undefined, options);
        if (!sameRange(next, state.loopRange)) context.store.set({ loopRange: next });
      }
    });

    const setPosition = (raw: number, reason: TransportReason, event?: Event) => {
      const next = settlePosition(raw, context.options());
      if (next === context.store.get().position) return true;
      // An app that holds the position renders it here, so a commit right after reads the one the bar shows.
      return flushSync(() => change("position", next, { reason, event }));
    };

    const setFlag = (key: Latch, next: boolean, reason: TransportReason, event?: Event) => {
      if (context.store.get()[key] === next) return true;
      if (reason !== "imperative") expectedLatch = { key, value: next };
      const accepted = change(key, next, { reason, event });
      if (!accepted && expectedLatch?.key === key) expectedLatch = null;
      return accepted;
    };

    /** The bar line before or after the playhead. */
    const barLine = (direction: 1 | -1) =>
      settlePosition(gridStep(context.store.get().position, timingOf(context.options()).bar, direction), context.options());

    const skip = (direction: 1 | -1, reason: TransportReason, event?: Event) => {
      const next = barLine(direction);
      if (next === context.store.get().position) return true;
      if (reason !== "imperative") expectedSkip = next;
      const accepted = change("position", next, { reason, event });
      if (!accepted) expectedSkip = null;
      if (accepted) commit("position", next, { reason, event });
      return accepted;
    };

    /** Where stop returns: the loop start while looping, else the top of the song. */
    const home = () => {
      const state = context.store.get();
      return settlePosition(state.looping && state.loopRange ? state.loopRange.start : 0, context.options());
    };

    const stop = (reason: TransportReason, event?: Event) => {
      // An agent's stop stays silent, like every other agent move.
      const why = reason === "imperative" ? "imperative" : "stop";
      const results = [setFlag("recording", false, why, event), setFlag("playing", false, why, event)];
      const next = home();
      const accepted = setPosition(next, "stop", event);
      // The store still holds the old position when the app holds the value, so the new one is named.
      if (accepted) commit("position", next, { reason: "stop", event });
      return [...results, accepted].every(Boolean);
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("The transport bar is disabled.");
    };

    const describe = () => {
      const { playing, recording, looping, position } = context.store.get();
      return { playing, recording, looping, position };
    };

    // An agent's change renders at once, so its answer is the transport as the
    // app shows it after the change. `false` means the app has not taken it: the
    // agent waits a moment, and the step fails if nothing comes.
    const answer = (took: boolean) => (took ? describe() : false);

    const kept = (what: string) => new Error(`The app kept ${what}; the change was canceled.`);

    const fractionAt = (x: number, el: HTMLElement) => {
      const box = el.getBoundingClientRect();
      return clamp((x - box.left) / Math.max(1, box.width), 0, 1);
    };

    const moveLoopEdge = (edge: "start" | "end", seconds: number, reason: TransportReason, event?: Event) => {
      const options = context.options();
      const range = context.store.get().loopRange;
      if (!range) return false;
      const { beat, duration } = timingOf(options);
      const gap = Math.min(beat, duration);
      const next =
        edge === "start"
          ? { start: round(clamp(seconds, 0, range.end - gap)), end: range.end }
          : { start: range.start, end: round(clamp(seconds, range.start + gap, duration)) };
      if (sameRange(next, range)) return true;
      return change("loopRange", next, { reason, event });
    };

    return {
      /** Starts playback; the app's clock moves the position. */
      play: () => {
        guard();
        if (!flushSync(() => setFlag("playing", true, "imperative"))) throw kept("the transport stopped");
        // `play` and `pause` pass even when they answer `false`, so they say it in words.
        return answer(context.store.get().playing) || "The app has not started playing yet.";
      },
      /** Pauses where the playhead is. */
      pause: () => {
        guard();
        if (!flushSync(() => setFlag("playing", false, "imperative"))) throw kept("the transport playing");
        return answer(!context.store.get().playing) || "The app has not paused yet: it is still playing.";
      },
      /** Pauses, ends any recording, and returns to the start, or to the loop start while looping. */
      stop: () => {
        guard();
        const before = context.store.get();
        const stopped = !before.playing && !before.recording && before.position === home();
        if (!flushSync(() => stop("imperative"))) throw kept("part of the transport where it was");
        const after = context.store.get();
        return answer(
          stopped || after.playing !== before.playing || after.recording !== before.recording || after.position !== before.position,
        );
      },
      /** Moves the playhead to a position in seconds. */
      seek: (seconds: number) => {
        guard();
        const { duration } = timingOf(context.options());
        if (typeof seconds !== "number" || !Number.isFinite(seconds)) throw new Error(`Seek takes a number of seconds, not ${String(seconds)}.`);
        if (seconds < 0 || seconds > duration) throw new Error(`The song runs from 0 to ${duration} seconds; ${seconds} is outside.`);
        const before = context.store.get().position;
        const next = settlePosition(seconds, context.options());
        if (!setPosition(next, "imperative")) throw kept(`the playhead at ${before} seconds`);
        commit("position", next, { reason: "imperative" });
        return answer(next === before || context.store.get().position !== before);
      },
      /** Moves to the previous bar line ("back") or the next one ("forward"). */
      skip: (direction: "back" | "forward") => {
        guard();
        if (direction !== "back" && direction !== "forward") throw new Error(`Skip takes "back" or "forward", not ${String(direction)}.`);
        const before = context.store.get().position;
        const way = direction === "forward" ? 1 : -1;
        const next = barLine(way);
        if (!flushSync(() => skip(way, "imperative"))) throw kept(`the playhead at ${before} seconds`);
        return answer(next === before || context.store.get().position !== before);
      },
      /** Turns looping on or off. */
      setLooping: (looping: boolean) => {
        guard();
        if (typeof looping !== "boolean") throw new Error(`Looping takes true or false, not ${String(looping)}.`);
        if (!flushSync(() => setFlag("looping", looping, "imperative"))) throw kept(`looping ${looping ? "off" : "on"}`);
        return answer(context.store.get().looping === looping);
      },
      /** Sets the loop, in seconds; it must lie inside the song and be at least one beat long. */
      setLoopRange: (start: number, end: number) => {
        guard();
        const options = context.options();
        const { duration, beat } = timingOf(options);
        for (const [name, value] of [
          ["start", start],
          ["end", end],
        ] as const) {
          if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`The loop ${name} takes a number of seconds, not ${String(value)}.`);
          if (value < 0 || value > duration) throw new Error(`The song runs from 0 to ${duration} seconds; a loop ${name} of ${value} is outside.`);
        }
        if (end - start < Math.min(beat, duration)) throw new Error(`A loop is at least one beat (${round(beat)} seconds) long.`);
        const next = { start: round(start), end: round(end) };
        const before = context.store.get().loopRange;
        if (sameRange(next, before)) return before;
        if (!flushSync(() => change("loopRange", next, { reason: "imperative" }))) {
          throw kept(before ? `the loop at ${before.start} to ${before.end} seconds` : "the song without a loop");
        }
        const after = context.store.get().loopRange;
        if (!sameRange(after, before)) return after;
        // The step's own check of a `set` skips a value that is an object, so this one says it in words.
        return `The app has not set the loop yet${before ? `: it is still ${before.start} to ${before.end} seconds` : ""}.`;
      },
      /** Arms or ends recording. Starting one needs the app's allowAgentRecording. */
      setRecording: (recording: boolean) => {
        guard();
        if (typeof recording !== "boolean") throw new Error(`Recording takes true or false, not ${String(recording)}.`);
        if (recording && !context.options().allowAgentRecording) {
          throw new Error("Recording by an agent is off. Only a person can start a recording unless the app sets allowAgentRecording.");
        }
        if (!flushSync(() => setFlag("recording", recording, "imperative"))) throw kept(`recording ${recording ? "off" : "on"}`);
        return answer(context.store.get().recording === recording);
      },
      press: (control: "play" | "stop" | "record" | "loop" | "back" | "forward" | "display", event?: Event) => {
        if (context.options().disabled) return;
        const state = context.store.get();
        if (control === "play") setFlag("playing", !state.playing, "press", event);
        else if (control === "stop") stop("press", event);
        else if (control === "record") setFlag("recording", !state.recording, "press", event);
        else if (control === "loop") setFlag("looping", !state.looping, "press", event);
        else if (control === "back" || control === "forward") skip(control === "forward" ? 1 : -1, "skip", event);
        else change("display", state.display === "time" ? "bars" : "time", { reason: "press", event });
      },
      keydown: (event: KeyboardEvent) => {
        if (context.options().disabled) return;
        if (event.key === " ") {
          event.preventDefault();
          setFlag("playing", !context.store.get().playing, "keyboard", event);
          return;
        }
        const move = stepFromKey(event, { orientation: "horizontal" });
        if (!move) return;
        event.preventDefault();
        const state = context.store.get();
        const { beat, bar, duration } = timingOf(context.options());
        const size = move.size === "large" ? bar : state.display === "bars" ? beat : 1;
        const next = move.bound ? (move.bound === "min" ? 0 : duration) : gridStep(state.position, size, move.direction);
        if (setPosition(next, "keyboard", event)) commit("position", context.store.get().position, { reason: "keyboard", event });
      },
      loopKeydown: (edge: "start" | "end", event: KeyboardEvent) => {
        if (context.options().disabled) return;
        const range = context.store.get().loopRange;
        const move = stepFromKey(event, { orientation: "horizontal" });
        if (!range || !move) return;
        event.preventDefault();
        const { beat, bar, duration } = timingOf(context.options());
        const at = range[edge];
        const next = move.bound ? (move.bound === "min" ? 0 : duration) : gridStep(at, move.size === "large" ? bar : beat, move.direction);
        moveLoopEdge(edge, next, "keyboard", event);
      },
      pointerdown: (event: PointerEvent, track: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        track.focus({ preventScroll: true });
        stopDrag?.();
        const start = context.store.get().position;
        const { duration } = timingOf(context.options());
        setPosition(fractionAt(event.clientX, track) * duration, "track-press", event);
        context.store.set({ scrubbing: true });
        stopDrag = bindDrag(track, event, {
          threshold: 0,
          cancelOnEscape: true,
          onMove: ({ x, event: moveEvent }) => {
            setPosition(fractionAt(x, track) * timingOf(context.options()).duration, "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ scrubbing: false });
            if (canceled && endEvent.type !== "pointercancel") setPosition(start, "drag", endEvent);
            commit("position", context.store.get().position, { reason: "drag", event: endEvent });
          },
        });
      },
      loopPointerdown: (edge: "start" | "end", event: PointerEvent, handle: HTMLElement, strip: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        const range = context.store.get().loopRange;
        if (!range) return;
        event.preventDefault();
        event.stopPropagation();
        handle.focus({ preventScroll: true });
        stopDrag?.();
        const before = range;
        // Holds the offset between the finger and the edge, so the edge does not jump on press.
        const { duration } = timingOf(context.options());
        const offset = range[edge] - fractionAt(event.clientX, strip) * duration;
        context.store.set({ grabbing: edge });
        stopDrag = bindDrag(strip, event, {
          threshold: 2,
          cancelOnEscape: true,
          onMove: ({ x, event: moveEvent }) => {
            const timing = timingOf(context.options());
            const raw = fractionAt(x, strip) * timing.duration + offset;
            const next = moveEvent.shiftKey ? raw : Math.round(raw / timing.beat) * timing.beat;
            moveLoopEdge(edge, next, "drag", moveEvent);
          },
          onEnd: (endEvent, canceled) => {
            stopDrag = undefined;
            context.store.set({ grabbing: null });
            if (canceled && endEvent.type !== "pointercancel" && !sameRange(context.store.get().loopRange, before)) {
              change("loopRange", before, { reason: "drag", event: endEvent });
            }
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
        "data-playing": state.playing ? "" : undefined,
        "data-recording": state.recording ? "" : undefined,
        "data-looping": state.looping ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    play: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("play", event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined, "data-on": state.playing ? "" : undefined }),
    }),
    stop: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("stop", event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined }),
    }),
    record: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("record", event),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.recording),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-on": state.recording ? "" : undefined,
      }),
    }),
    loop: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("loop", event),
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.looping),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-on": state.looping ? "" : undefined,
      }),
    }),
    back: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("back", event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined }),
    }),
    forward: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("forward", event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined }),
    }),
    display: slot({
      role: "button",
      focus: "native",
      press: ({ api }, event) => api.press("display", event),
      attrs: (state) => ({ type: "button", "aria-disabled": state.disabled ? "true" : undefined }),
    }),
    timeline: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-valuenow": String(Math.round(state.position * 100) / 100),
        "aria-valuemin": "0",
        "aria-valuemax": String(state.duration),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-scrubbing": state.scrubbing ? "" : undefined,
        style: "touch-action:none;user-select:none;-webkit-user-select:none",
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (el) api.pointerdown(event as PointerEvent, el as HTMLElement);
        },
        keydown: (event, { api }) => api.keydown(event as KeyboardEvent),
      },
    }),
    loopStart: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-valuenow": String(state.loopRange?.start ?? 0),
        "aria-valuemin": "0",
        "aria-valuemax": String(state.loopRange?.end ?? state.duration),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-grabbing": state.grabbing === "start" ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          const strip = (el as HTMLElement | null)?.parentElement;
          if (el && strip) api.loopPointerdown("start", event as PointerEvent, el as HTMLElement, strip);
        },
        keydown: (event, { api }) => api.loopKeydown("start", event as KeyboardEvent),
      },
    }),
    loopEnd: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"],
      attrs: (state) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-valuenow": String(state.loopRange?.end ?? state.duration),
        "aria-valuemin": String(state.loopRange?.start ?? 0),
        "aria-valuemax": String(state.duration),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-grabbing": state.grabbing === "end" ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          const strip = (el as HTMLElement | null)?.parentElement;
          if (el && strip) api.loopPointerdown("end", event as PointerEvent, el as HTMLElement, strip);
        },
        keydown: (event, { api }) => api.loopKeydown("end", event as KeyboardEvent),
      },
    }),
  }),
  agent: {
    actions: ["play", "pause", "stop", "seek", "skip", "setLooping", "setLoopRange", "setRecording"],
  },
});

type TransportState = {
  position: number;
  duration: number;
  playing: boolean;
  recording: boolean;
  looping: boolean;
  loopRange: TransportLoopRange | null;
  display: TransportDisplay;
  agentCanRecord: boolean;
  disabled: boolean;
  scrubbing: boolean;
  grabbing: "start" | "end" | null;
};

export type TransportBarProps = Omit<ComponentProps<"div">, "onChange" | "children"> & {
  /** Visible name of the transport; without one, `aria-label` or the default "Transport" names it. */
  label?: ReactNode;
  /** Controlled playhead, in seconds. The app's clock moves it while playing. */
  position?: number;
  /** Initial uncontrolled playhead, in seconds. Default: 0 */
  defaultPosition?: number;
  /** Length of the song, in seconds. The timeline is drawn only when it is above 0. */
  duration: number;
  /** Controlled play state. */
  playing?: boolean;
  /** Initial uncontrolled play state. Default: false */
  defaultPlaying?: boolean;
  /** Controlled record state. */
  recording?: boolean;
  /** Initial uncontrolled record state. Default: false */
  defaultRecording?: boolean;
  /** Controlled loop switch. */
  looping?: boolean;
  /** Initial uncontrolled loop switch. Default: false */
  defaultLooping?: boolean;
  /** Controlled loop, in seconds. With a loop, its two ends can be dragged above the timeline. */
  loopRange?: TransportLoopRange;
  /** Initial uncontrolled loop, in seconds. Without either, looping repeats the whole song. */
  defaultLoopRange?: TransportLoopRange;
  /** Controlled position format. */
  display?: TransportDisplay;
  /** Initial position format; a press on the display switches it. Default: "time" */
  defaultDisplay?: TransportDisplay;
  /** Beats per minute, for bars and beats, the ruler, and skipping. Default: 120 */
  tempo?: number;
  /** Beats in each bar. Default: 4 */
  beatsPerBar?: number;
  /** Lets an agent start a recording. Agents can always end one. Default: false */
  allowAgentRecording?: boolean;
  /** Disables every control, for people and agents. Default: false */
  disabled?: boolean;
  /** Plays a latch on play, record, and loop, and a tick on each skip. Default: false */
  sound?: boolean;
  /** Called when a person or agent moves the playhead; cancel to refuse it. */
  onPositionChange?: (position: number, details: ChangeDetails<TransportReason>) => void;
  /** Called when a scrub ends, or a key, skip, stop, or agent moved the playhead. */
  onPositionCommit?: (position: number, details: CommitDetails) => void;
  /** Called when play or pause is asked for; the app starts or stops its clock. */
  onPlayingChange?: (playing: boolean, details: ChangeDetails<TransportReason>) => void;
  /** Called when recording is armed or ended. */
  onRecordingChange?: (recording: boolean, details: ChangeDetails<TransportReason>) => void;
  /** Called when looping is switched. */
  onLoopingChange?: (looping: boolean, details: ChangeDetails<TransportReason>) => void;
  /** Called when an end of the loop moves. */
  onLoopRangeChange?: (range: TransportLoopRange, details: ChangeDetails<TransportReason>) => void;
  /** Called when the display switches between time and bars. */
  onDisplayChange?: (display: TransportDisplay, details: ChangeDetails<TransportReason>) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof transportBarMessages>;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Minutes, seconds, and hundredths, as on a recorder. */
function clockOf(seconds: number, hundredths = true) {
  const total = Math.floor(Math.max(0, seconds) * 100 + 1e-6);
  const minutes = Math.floor(total / 6000);
  const secs = Math.floor((total % 6000) / 100);
  return hundredths ? `${minutes}:${pad(secs)}.${pad(total % 100)}` : `${minutes}:${pad(secs)}`;
}

/** Bar, beat, and sixteenth, each counted from 1. */
function barsOf(seconds: number, beat: number, beatsPerBar: number) {
  const beats = Math.max(0, seconds) / beat;
  const whole = Math.floor(beats + 1e-6);
  const sixteenth = Math.min(4, Math.floor((beats - whole) * 4 + 1e-6) + 1);
  return { bar: Math.floor(whole / beatsPerBar) + 1, beat: (whole % beatsPerBar) + 1, sixteenth };
}

/**
 * A recorder's transport: play and pause, stop, record, loop, and skip by
 * bars, a position readout in time or bars and beats, and a timeline to
 * scrub with an optional loop. The app owns the clock; the bar reports what
 * the person or agent asked for.
 */
export function TransportBar({
  label,
  position,
  defaultPosition,
  duration,
  playing,
  defaultPlaying,
  recording,
  defaultRecording,
  looping,
  defaultLooping,
  loopRange,
  defaultLoopRange,
  display,
  defaultDisplay,
  tempo,
  beatsPerBar,
  allowAgentRecording = false,
  disabled = false,
  sound = false,
  onPositionChange,
  onPositionCommit,
  onPlayingChange,
  onRecordingChange,
  onLoopingChange,
  onLoopRangeChange,
  onDisplayChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: TransportBarProps) {
  const t = useMessages("transport-bar", transportBarMessages, labels);
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const loopHintId = useId();
  const playOn = useSound(toggleOnSound, { enabled: sound, volume: 0.7 });
  const playOff = useSound(toggleOffSound, { enabled: sound, volume: 0.7 });
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.8 });
  const timing = timingOf({ duration, tempo, beatsPerBar });
  const recordFrom = useRef<number | null>(null);

  const handle = usePrimitive(transportPrimitive, {
    position,
    defaultPosition: position === undefined ? defaultPosition : undefined,
    duration,
    playing,
    defaultPlaying: playing === undefined ? defaultPlaying : undefined,
    recording,
    defaultRecording: recording === undefined ? defaultRecording : undefined,
    looping,
    defaultLooping: looping === undefined ? defaultLooping : undefined,
    loopRange,
    defaultLoopRange: loopRange === undefined ? defaultLoopRange : undefined,
    display,
    defaultDisplay: display === undefined ? defaultDisplay : undefined,
    tempo,
    beatsPerBar,
    allowAgentRecording,
    disabled,
    onPositionChange,
    onPositionCommit,
    onPlayingChange,
    onRecordingChange,
    onLoopingChange,
    onLoopRangeChange,
    onDisplayChange,
    onLatch: (on: boolean) => (on ? playOn : playOff)(),
    onSkip: playTick,
  });

  const spokenPosition = (seconds: number, mode: TransportDisplay) => {
    if (mode === "time") return clockOf(seconds, false);
    const at = barsOf(seconds, timing.beat, timing.beatsPerBar);
    return t("barBeat", { bar: at.bar, beat: at.beat });
  };
  const spokenDuration = (mode: TransportDisplay) =>
    mode === "time" ? clockOf(timing.duration, false) : t("bars", { count: Math.round((timing.duration / timing.bar) * 100) / 100 });

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...(label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? t("name") }),
      className: cn("group/transport flex w-full max-w-xl flex-col gap-3", disabled && "opacity-45", className),
      children: (state: TransportState) => {
        if (state.recording && recordFrom.current === null) recordFrom.current = state.position;
        if (!state.recording) recordFrom.current = null;
        const valueText = t(state.recording ? "valueTextRecording" : "valueText", {
          position: spokenPosition(state.position, state.display),
          duration: spokenDuration(state.display),
        });
        return (
          <>
            {label ? (
              <span id={labelId} className="truncate text-sm font-medium text-foreground/80">
                {label}
              </span>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <div className="flex items-center gap-1">
                <TransportButton slotName="back" label={t("skipBack")}>
                  <SkipIcon direction={-1} />
                </TransportButton>
                <TransportButton slotName="stop" label={t("stop")}>
                  <span className="size-3 rounded-[3px] bg-current" />
                </TransportButton>
                <TransportButton slotName="play" label={state.playing ? t("pause") : t("play")} primary>
                  <PlayPauseIcon playing={state.playing} reduced={reduced} />
                </TransportButton>
                <TransportButton slotName="record" label={t("record")} tone="record">
                  <span className="relative grid size-3.5 place-items-center rounded-full border-2 border-current">
                    <span className="size-1.5 rounded-full bg-current opacity-0 transition-[opacity,scale] duration-200 group-data-[on]/btn:scale-[1.9] group-data-[on]/btn:opacity-100 motion-reduce:transition-none" />
                  </span>
                </TransportButton>
                <TransportButton slotName="loop" label={t("loop")}>
                  <LoopIcon />
                </TransportButton>
                <TransportButton slotName="forward" label={t("skipForward")}>
                  <SkipIcon direction={1} />
                </TransportButton>
              </div>
              <PositionDisplay
                state={state}
                timing={timing}
                switchLabel={state.display === "time" ? t("showBars") : t("showTime")}
                recordingTag={t("recordingTag")}
                reduced={reduced}
              />
            </div>
            {timing.duration > 0 ? (
              <Timeline
                state={state}
                timing={timing}
                recordFrom={recordFrom.current}
                valueText={valueText}
                timelineLabel={t("timeline")}
                hintId={hintId}
                loopHintId={loopHintId}
                loopStartLabel={t("loopStart")}
                loopEndLabel={t("loopEnd")}
                loopText={(seconds) => spokenPosition(seconds, state.display)}
              />
            ) : null}
            <span id={hintId} hidden>
              {t("hint")}
            </span>
            {state.loopRange ? (
              <span id={loopHintId} hidden>
                {t("loopHint")}
              </span>
            ) : null}
          </>
        );
      },
    },
    "div",
  );
}

type ButtonSlot = "play" | "stop" | "record" | "loop" | "back" | "forward";

function TransportButton({
  slotName,
  label,
  primary = false,
  tone,
  children,
}: {
  slotName: ButtonSlot;
  label: string;
  primary?: boolean;
  tone?: "record";
  children: ReactNode;
}) {
  return usePart(
    transportPrimitive,
    slotName,
    {},
    {
      "aria-label": label,
      className: cn(
        "group/btn inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground/75",
        primary ? "size-10" : "size-8",
        "transition-[background-color,color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:text-foreground active:scale-[0.94] motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        primary && "data-[on]:border-foreground data-[on]:bg-foreground data-[on]:text-background",
        tone === "record"
          ? "data-[on]:border-destructive data-[on]:text-destructive"
          : !primary && "data-[on]:border-foreground data-[on]:bg-foreground data-[on]:text-background",
        "aria-disabled:cursor-not-allowed aria-disabled:hover:border-border aria-disabled:hover:text-foreground/75",
      ),
      children: (
        <span aria-hidden="true" className="grid place-items-center">
          {children}
        </span>
      ),
    },
    "button",
  );
}

// Each half of the play triangle has four corners, as each pause bar does,
// so one shape turns into the other point for point.
const PLAY_LEFT = "M4.5 2.5 L8.75 5.1 L8.75 10.9 L4.5 13.5 Z";
const PLAY_RIGHT = "M8.75 5.1 L13 8 L13 8 L8.75 10.9 Z";
const PAUSE_LEFT = "M3.75 2.75 L6.75 2.75 L6.75 13.25 L3.75 13.25 Z";
const PAUSE_RIGHT = "M9.25 2.75 L12.25 2.75 L12.25 13.25 L9.25 13.25 Z";

function PlayPauseIcon({ playing, reduced }: { playing: boolean; reduced: boolean }) {
  const transition = reduced ? { duration: 0 } : SPRING_SWAP;
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor" strokeLinejoin="round" stroke="currentColor" strokeWidth={1}>
      <motion.path initial={false} animate={{ d: playing ? PAUSE_LEFT : PLAY_LEFT }} transition={transition} />
      <motion.path initial={false} animate={{ d: playing ? PAUSE_RIGHT : PLAY_RIGHT }} transition={transition} />
    </svg>
  );
}

function SkipIcon({ direction }: { direction: 1 | -1 }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-3.5", direction < 0 && "-scale-x-100")} fill="currentColor" stroke="currentColor" strokeWidth={1} strokeLinejoin="round">
      <path d="M2.5 3.5 L8 8 L2.5 12.5 Z" />
      <path d="M7.5 3.5 L13 8 L7.5 12.5 Z" />
      <path d="M13.5 3 L13.5 13" fill="none" strokeWidth={1.75} strokeLinecap="round" />
    </svg>
  );
}

function LoopIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5 V7.5 A3 3 0 0 1 6 4.5 H12.5" />
      <path d="M10.5 2.5 L12.5 4.5 L10.5 6.5" />
      <path d="M13 6.5 V8.5 A3 3 0 0 1 10 11.5 H3.5" />
      <path d="M5.5 13.5 L3.5 11.5 L5.5 9.5" />
    </svg>
  );
}

type Timing = ReturnType<typeof timingOf>;

/** The readout: time or bars and beats; a press switches between them. While recording, a REC tag takes the icon's place. */
function PositionDisplay({
  state,
  timing,
  switchLabel,
  recordingTag,
  reduced,
}: {
  state: TransportState;
  timing: Timing;
  switchLabel: string;
  recordingTag: string;
  reduced: boolean;
}) {
  const at = barsOf(state.position, timing.beat, timing.beatsPerBar);
  const text = state.display === "time" ? clockOf(state.position) : `${at.bar}.${at.beat}.${at.sixteenth}`;
  return usePart(
    transportPrimitive,
    "display",
    {},
    {
      "aria-label": switchLabel,
      className: cn(
        "group/display inline-flex h-10 w-40 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-2 pr-3 pl-2 shadow-inner",
        "transition-[border-color] duration-150 hover:border-border-strong",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "aria-disabled:cursor-not-allowed aria-disabled:hover:border-border",
      ),
      children: (
        <>
          <span aria-hidden="true" className="relative grid h-5 w-10 shrink-0 place-items-center">
            <span
              className={cn(
                "absolute inset-0 grid place-items-center text-muted-foreground transition-[opacity,scale] duration-200 motion-reduce:transition-none",
                state.recording && "scale-75 opacity-0",
              )}
            >
              {state.display === "time" ? <ClockGlyph /> : <BarsGlyph />}
            </span>
            <span
              className={cn(
                "absolute inset-0 flex items-center justify-center gap-1 rounded-full border border-destructive/60 font-mono text-[10px] font-semibold leading-none tracking-wide text-destructive transition-[opacity,scale] duration-200 motion-reduce:transition-none",
                state.recording ? "opacity-100" : "scale-75 opacity-0",
              )}
            >
              <span className={cn("size-1.5 rounded-full bg-current", state.recording && !reduced && "animate-pulse")} />
              {recordingTag}
            </span>
          </span>
          <span aria-hidden="true" className="ml-auto font-mono text-base font-medium tabular-nums tracking-tight text-foreground">
            {text}
          </span>
        </>
      ),
    },
    "button",
  );
}

function ClockGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5 V8 L10 9.5" />
    </svg>
  );
}

function BarsGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M3 3 V13 M8 6 V13 M13 3 V13" />
    </svg>
  );
}

/** The smallest power of two at or above a number. */
const powerOfTwo = (n: number) => 2 ** Math.max(0, Math.ceil(Math.log2(Math.max(1, n))));

/**
 * Ruler marks: bar lines while at most 48 fit, else every 2, 4, 8... bars;
 * beats when the song is short; and at most 8 labelled lines, every 4, 8,
 * 16... bars, so the labels never crowd.
 */
function rulerOf(timing: Timing) {
  if (timing.duration <= 0) return [];
  const bars = timing.duration / timing.bar;
  const every = powerOfTwo(bars / 48);
  const labelled = Math.max(every * 4, 4 * powerOfTwo(bars / 32));
  const marks: { at: number; kind: "bar" | "beat" | "major"; key: string; bar: number }[] = [];
  for (let bar = 0; bar * timing.bar <= timing.duration + 1e-6; bar += every) {
    const at = (bar * timing.bar) / timing.duration;
    if (bar > 0 && at < 1 - 1e-6) marks.push({ at, kind: bar % labelled === 0 ? "major" : "bar", key: `b${bar}`, bar: bar + 1 });
    if (bars <= 12) {
      for (let beat = 1; beat < timing.beatsPerBar; beat++) {
        const seconds = bar * timing.bar + beat * timing.beat;
        if (seconds < timing.duration) marks.push({ at: seconds / timing.duration, kind: "beat", key: `b${bar}.${beat}`, bar: bar + 1 });
      }
    }
  }
  return marks;
}

function Timeline({
  state,
  timing,
  recordFrom,
  valueText,
  timelineLabel,
  hintId,
  loopHintId,
  loopStartLabel,
  loopEndLabel,
  loopText,
}: {
  state: TransportState;
  timing: Timing;
  recordFrom: number | null;
  valueText: string;
  timelineLabel: string;
  hintId: string;
  loopHintId: string;
  loopStartLabel: string;
  loopEndLabel: string;
  loopText: (seconds: number) => string;
}) {
  const { duration, beat, beatsPerBar, bar, tempo } = timing;
  const marks = useMemo(() => rulerOf({ duration, beat, beatsPerBar, bar, tempo }), [duration, beat, beatsPerBar, bar, tempo]);
  const pct = (seconds: number) => (timing.duration > 0 ? (clamp(seconds, 0, timing.duration) / timing.duration) * 100 : 0);
  const range = state.loopRange;
  const loopShown = state.looping ? (range ?? { start: 0, end: timing.duration }) : null;
  const recorded = recordFrom !== null && state.recording ? [Math.min(recordFrom, state.position), Math.max(recordFrom, state.position)] : null;

  return (
    <div className="flex flex-col gap-1">
      {range ? (
        <div className="relative h-6">
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-2.5 rounded-full transition-colors duration-200",
              state.looping ? "bg-foreground/22" : "bg-foreground/8",
            )}
            style={{ left: `${pct(range.start)}%`, right: `${100 - pct(range.end)}%` }}
          />
          <LoopHandle edge="start" at={pct(range.start)} label={loopStartLabel} text={loopText(range.start)} hintId={loopHintId} />
          <LoopHandle edge="end" at={pct(range.end)} label={loopEndLabel} text={loopText(range.end)} hintId={loopHintId} />
        </div>
      ) : null}
      <TimelinePart label={timelineLabel} valueText={valueText} hintId={hintId}>
        {/* Ruler: bar lines, stronger every four bars, and beats on a short song. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0">
          {marks.map((mark) => (
            <span
              key={mark.key}
              className={cn(
                "absolute bottom-0 w-px",
                mark.kind === "major" ? "h-full bg-foreground/16" : mark.kind === "bar" ? "h-1/2 bg-foreground/12" : "h-1/4 bg-foreground/8",
              )}
              style={{ left: `${mark.at * 100}%` }}
            />
          ))}
          {/* Labels where the strong lines fall, in the readout's format. */}
          {[{ at: 0, key: "n1", bar: 1 }, ...marks.filter((mark) => mark.kind === "major")].map((mark) => (
            <span
              key={`n${mark.key}`}
              className="absolute top-1 pl-1 font-mono text-[10px] leading-none tabular-nums text-muted-foreground/80"
              style={{ left: `${mark.at * 100}%` }}
            >
              {state.display === "bars" ? mark.bar : clockOf(mark.at * timing.duration, false)}
            </span>
          ))}
        </span>
        {loopShown ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 border-x border-foreground/35 bg-foreground/[0.06]"
            style={{ left: `${pct(loopShown.start)}%`, right: `${100 - pct(loopShown.end)}%` }}
          />
        ) : null}
        {recorded ? (
          // The take so far, hatched so it reads without its colour; clipped, so it never moves layout.
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 text-destructive"
            style={{
              clipPath: `inset(0 ${100 - pct(recorded[1])}% 0 ${pct(recorded[0])}%)`,
              backgroundImage: "repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 6px)",
              opacity: 0.35,
            }}
          />
        ) : null}
        {/* Playhead: a full-width layer moved by transform, with a line and a small cap. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ transform: `translateX(${pct(state.position)}%)` }}
        >
          <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 rounded-full bg-foreground" />
          <span className="absolute top-0 left-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] bg-foreground shadow-sm" />
        </span>
      </TimelinePart>
    </div>
  );
}

function TimelinePart({ label, valueText, hintId, children }: { label: string; valueText: string; hintId: string; children: ReactNode }) {
  return usePart(
    transportPrimitive,
    "timeline",
    {},
    {
      "aria-label": label,
      "aria-valuetext": valueText,
      "aria-describedby": hintId,
      className: cn(
        "relative h-10 w-full cursor-pointer rounded-lg border border-border bg-card shadow-xs",
        "transition-[border-color] duration-150 hover:border-border-strong data-[scrubbing]:border-border-strong",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "group-data-[disabled]/transport:cursor-not-allowed group-data-[disabled]/transport:hover:border-border",
      ),
      children,
    },
    "div",
  );
}

/** One end of the loop: a bracket you can drag along the strip above the timeline. */
function LoopHandle({ edge, at, label, text, hintId }: { edge: "start" | "end"; at: number; label: string; text: string; hintId: string }) {
  return usePart(
    transportPrimitive,
    edge === "start" ? "loopStart" : "loopEnd",
    {},
    {
      "aria-label": label,
      "aria-valuetext": text,
      "aria-describedby": hintId,
      style: { left: `${at}%`, touchAction: "none" },
      className: cn(
        "absolute top-0 grid h-6 w-6 -translate-x-1/2 cursor-ew-resize place-items-center rounded-md",
        "focus-visible:outline-2 focus-visible:outline-ring",
        "group-data-[disabled]/transport:cursor-not-allowed",
      ),
      children: (
        <span
          aria-hidden="true"
          className={cn(
            "h-4 w-1.5 border-y-2 border-foreground/70 transition-[border-color] duration-150",
            edge === "start" ? "translate-x-0.5 rounded-l-sm border-l-2" : "-translate-x-0.5 rounded-r-sm border-r-2",
            "[[data-grabbing]>&]:border-foreground",
          )}
        />
      ),
    },
    "div",
  );
}
