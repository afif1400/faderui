"use client";

import { bindDrag, type ChangeDetails, createChange, createGridFocus, definePrimitive, type GridCell } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for StepSequencer. */
export const stepSequencerMessages = {
  name: "Step sequencer",
  stepOff: "Step {step}",
  stepOn: "Step {step}, on",
  stepAccent: "Step {step}, accent",
  clear: "Clear {track}",
  hint: "Arrow keys move between steps. Space or Enter turns a step on, then accents it, then turns it off. Delete turns it off. Drag across steps to paint the same state.",
};

/** One row of the sequencer. */
export type StepSequencerTrack = {
  /** Stable key for the track's pattern in `value`. */
  id: string;
  /** Name shown at the start of the row and read aloud. */
  name: string;
};

/**
 * Each track's steps as a string, one character a step: `.` off, `x` on,
 * `X` accent. `{ kick: "X...x...X...x..." }`
 */
export type StepSequencerPattern = Record<string, string>;

type StepChar = "." | "x" | "X";
type SequencerReason = "press" | "paint" | "keyboard" | "clear" | "imperative";

type SequencerOptions = {
  tracks?: readonly StepSequencerTrack[];
  steps?: number;
  value?: StepSequencerPattern;
  defaultValue?: StepSequencerPattern;
  playhead?: number | null;
  disabled?: boolean;
  onValueChange?: (value: StepSequencerPattern, details: ChangeDetails<SequencerReason>) => void;
  onStepSound?: (char: StepChar) => void;
};

const NEXT: Record<StepChar, StepChar> = { ".": "x", x: "X", X: "." };
/** Pixels between the points checked along a painted stroke; well under a step's width. */
const PAINT_HOP = 8;
const WORDS: Record<string, StepChar> = { off: ".", on: "x", accent: "X" };

const stepsOf = (options: SequencerOptions) =>
  Number.isFinite(options.steps) && (options.steps as number) >= 1 ? Math.min(64, Math.round(options.steps as number)) : 16;

const tracksOf = (options: SequencerOptions) => options.tracks ?? [];

/** Every track's pattern at the step count, with anything unknown read as off. */
function settle(value: StepSequencerPattern | undefined, options: SequencerOptions): StepSequencerPattern {
  const steps = stepsOf(options);
  const out: StepSequencerPattern = {};
  for (const track of tracksOf(options)) {
    const raw = value?.[track.id] ?? "";
    let row = "";
    for (let i = 0; i < steps; i++) row += raw[i] === "x" || raw[i] === "X" ? raw[i] : ".";
    out[track.id] = row;
  }
  return out;
}

const samePattern = (a: StepSequencerPattern, b: StepSequencerPattern) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
};

const overflows = (box: HTMLElement | null | undefined) => Boolean(box && box.scrollWidth > box.clientWidth + 1);

const playingOf = (options: SequencerOptions) => {
  const at = options.playhead;
  if (typeof at !== "number" || !Number.isFinite(at)) return null;
  const steps = stepsOf(options);
  return at >= 0 && at < steps ? Math.floor(at) + 1 : null;
};

const sequencerPrimitive = definePrimitive({
  name: "step-sequencer",
  options: {
    tracks: "value",
    steps: "number",
    value: "value",
    defaultValue: "value",
    playhead: "value",
    disabled: "boolean",
    onValueChange: "callback",
    onStepSound: "callback",
  },
  // What an agent reads: each track's pattern by id, the tracks' names, how
  // many steps there are, and the step playing now, counted from 1.
  controlled: ["value", "tracks", "steps", "playingStep", "disabled"],
  state: (options: SequencerOptions) => ({
    value: settle(options.value ?? options.defaultValue, options),
    tracks: tracksOf(options).map((track) => ({ id: track.id, name: track.name })),
    steps: stepsOf(options),
    playingStep: playingOf(options),
    disabled: Boolean(options.disabled),
    active: null as GridCell | null,
    painting: false,
  }),
  sync: (options: SequencerOptions) => ({
    tracks: tracksOf(options).map((track) => ({ id: track.id, name: track.name })),
    steps: stepsOf(options),
    playingStep: playingOf(options),
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: settle(options.value, options) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let stopPaint: (() => void) | undefined;
    // A step clicks only once the grid shows its new state, so a change the
    // app cancels or never passes back stays silent.
    let expected: { id: string; step: number; char: StepChar } | null = null;
    const unsubscribe = context.store.subscribe(() => {
      if (expected && context.store.get().value[expected.id]?.[expected.step] === expected.char) {
        const { char } = expected;
        expected = null;
        context.options().onStepSound?.(char);
      }
    });
    context.onDestroy(() => {
      stopPaint?.();
      unsubscribe();
    });
    context.onOptions((options) => {
      if (options.value !== undefined) return;
      const { value } = context.store.get();
      const next = settle(value, options);
      if (!samePattern(next, value)) context.store.set({ value: next });
    });

    const grid = createGridFocus(context, {
      key: "active",
      rows: () => tracksOf(context.options()).length,
      cols: () => stepsOf(context.options()) + 1,
      // A track's clear button takes focus only while there is something to clear.
      disabled: (cell) => {
        if (cell.col < stepsOf(context.options())) return false;
        const track = tracksOf(context.options())[cell.row];
        return !track || !/[xX]/.test(context.store.get().value[track.id] ?? "");
      },
    });

    const withTrack = (pattern: StepSequencerPattern, id: string, row: string) => ({ ...pattern, [id]: row });

    /** Sets steps to one state in a single change; true when the grid accepted it. */
    const setSteps = (cells: readonly GridCell[], char: StepChar, reason: SequencerReason, event?: Event) => {
      const tracks = tracksOf(context.options());
      const { value } = context.store.get();
      let next = value;
      let changed: typeof expected = null;
      for (const { row, col } of cells) {
        const track = tracks[row];
        if (!track) return false;
        const current = next[track.id] ?? "";
        if (current[col] === char) continue;
        next = withTrack(next, track.id, current.slice(0, col) + char + current.slice(col + 1));
        changed = { id: track.id, step: col, char };
      }
      if (!changed) return true;
      expected = reason === "imperative" ? null : changed;
      const accepted = change("value", next, { reason, event });
      if (!accepted) expected = null;
      return accepted;
    };
    const setStep = (row: number, col: number, char: StepChar, reason: SequencerReason, event?: Event) =>
      setSteps([{ row, col }], char, reason, event);

    const clearRow = (row: number, reason: SequencerReason, event?: Event) => {
      const track = tracksOf(context.options())[row];
      if (!track) return false;
      const { value } = context.store.get();
      const empty = ".".repeat(stepsOf(context.options()));
      if (value[track.id] === empty) return true;
      return change("value", withTrack(value, track.id, empty), { reason, event });
    };

    /** A finger on a grid that scrolls: the step changes on release, unless the browser took the touch to scroll. */
    const tap = (event: PointerEvent, cell: GridCell, el: HTMLElement) => {
      stopPaint?.();
      const release = (end: PointerEvent) => {
        if (end.pointerId !== event.pointerId) return;
        stopPaint?.();
        if (end.type === "pointercancel" || Math.hypot(end.clientX - event.clientX, end.clientY - event.clientY) > 10) return;
        grid.focus(cell, { reason: "item-press", event: end });
        const track = tracksOf(context.options())[cell.row];
        if (context.options().disabled || !track) return;
        const current = (context.store.get().value[track.id]?.[cell.col] ?? ".") as StepChar;
        setStep(cell.row, cell.col, NEXT[current], "press", end);
      };
      stopPaint = () => {
        stopPaint = undefined;
        el.removeEventListener("pointerup", release);
        el.removeEventListener("pointercancel", release);
      };
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
    };

    const guard = () => {
      if (context.options().disabled) throw new Error("The step sequencer is disabled.");
    };

    /** Finds a track by id or name, case ignored. */
    const findTrack = (ref: unknown) => {
      const tracks = tracksOf(context.options());
      const wanted = String(ref).trim().toLowerCase();
      const row = tracks.findIndex((track) => track.id.toLowerCase() === wanted || track.name.toLowerCase() === wanted);
      if (row < 0) throw new Error(`No track "${String(ref)}". Tracks: ${tracks.map((track) => track.name).join(", ")}.`);
      return { row, track: tracks[row] };
    };

    /**
     * An agent's change to one track. The app's change renders at once, so the
     * answer is the pattern the grid shows after it. `false` means the app has
     * not taken it: the agent waits a moment, and the step fails if nothing comes.
     */
    const agentRow = (track: StepSequencerTrack, apply: () => boolean, took: (row: string) => boolean) => {
      const before = context.store.get().value[track.id];
      if (!flushSync(apply)) throw new Error(`The app kept the ${track.name} pattern; the change was canceled.`);
      const after = context.store.get().value[track.id];
      return after === before && !took(after) ? false : after;
    };

    return {
      grid,
      /** Sets one step of a track, counted from 1, to "on", "off", or "accent". */
      setStep: (track: string, step: number, state: string | boolean) => {
        guard();
        const found = findTrack(track);
        const steps = stepsOf(context.options());
        if (typeof step !== "number" || !Number.isInteger(step) || step < 1 || step > steps) {
          throw new Error(`Steps run from 1 to ${steps}; ${String(step)} is not one of them.`);
        }
        const char = typeof state === "boolean" ? (state ? "x" : ".") : WORDS[String(state).toLowerCase()];
        if (!char) throw new Error(`A step is "on", "off", or "accent", not ${String(state)}.`);
        return agentRow(
          found.track,
          () => setStep(found.row, step - 1, char, "imperative"),
          (row) => row[step - 1] === char,
        );
      },
      /** Sets a whole track from a string with one character a step: "." off, "x" on, "X" accent. */
      setTrack: (track: string, pattern: string) => {
        guard();
        const found = findTrack(track);
        const steps = stepsOf(context.options());
        if (typeof pattern !== "string" || pattern.length !== steps || /[^.xX]/.test(pattern)) {
          throw new Error(`A pattern is ${steps} characters of "." for off, "x" for on, and "X" for accent, like "${"x...".repeat(Math.ceil(steps / 4)).slice(0, steps)}".`);
        }
        const { value } = context.store.get();
        if (value[found.track.id] === pattern) return pattern;
        return agentRow(
          found.track,
          () => change("value", withTrack(value, found.track.id, pattern), { reason: "imperative" }),
          (row) => row === pattern,
        );
      },
      /** Turns every step of a track off. */
      clearTrack: (track: string) => {
        guard();
        const found = findTrack(track);
        const answer = agentRow(
          found.track,
          () => clearRow(found.row, "imperative"),
          (row) => !/[xX]/.test(row),
        );
        // A `clear` passes even when it answers `false`, so this one says it in words.
        return answer === false
          ? `The app has not cleared ${found.track.name} yet: it is still "${context.store.get().value[found.track.id]}".`
          : answer;
      },
      sync: (cell: GridCell) => {
        const active = grid.active();
        if (!active || active.row !== cell.row || active.col !== cell.col) grid.focus({ row: cell.row, col: cell.col }, { reason: "imperative" });
      },
      clear: (row: number, event?: Event) => {
        if (context.options().disabled) return;
        const hadFocus = typeof document !== "undefined" && document.activeElement instanceof HTMLElement && document.activeElement.dataset.clear !== undefined;
        // The clear button leaves once the track is empty; focus moves to the row's first step.
        if (clearRow(row, "clear", event) && hadFocus) grid.focus({ row, col: 0 }, { reason: "imperative" });
      },
      cellKeydown: (event: KeyboardEvent, cell: GridCell) => {
        if (grid.keydown(event)) return;
        if (context.options().disabled) return;
        const track = tracksOf(context.options())[cell.row];
        if (!track) return;
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          const current = (context.store.get().value[track.id]?.[cell.col] ?? ".") as StepChar;
          setStep(cell.row, cell.col, NEXT[current], "keyboard", event);
        } else if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          setStep(cell.row, cell.col, ".", "keyboard", event);
        }
      },
      pointerdown: (event: PointerEvent, cell: GridCell, el: HTMLElement) => {
        if (event.button !== 0) return;
        const surface = el.closest<HTMLElement>("[data-step-grid]");
        // Where the grid is wider than its box, a finger scrolls it, so a tap
        // sets the step as it lifts and a swipe never paints on its way.
        if (event.pointerType === "touch" && overflows(surface?.parentElement)) {
          tap(event, cell, el);
          return;
        }
        grid.focus(cell, { reason: "item-press", event });
        if (context.options().disabled) return;
        const track = tracksOf(context.options())[cell.row];
        if (!track || !surface) return;
        event.preventDefault();
        stopPaint?.();
        // The first step decides the stroke: every step the pointer crosses takes its new state.
        const paint = NEXT[(context.store.get().value[track.id]?.[cell.col] ?? ".") as StepChar];
        setStep(cell.row, cell.col, paint, "press", event);
        let last = `${cell.row}:${cell.col}`;
        let from = { x: event.clientX, y: event.clientY };
        context.store.set({ painting: true });
        stopPaint = bindDrag(surface, event, {
          threshold: 0,
          onMove: ({ x, y, event: moveEvent }) => {
            // A fast pointer jumps over steps between two frames, so walk the line between them.
            const crossed: GridCell[] = [];
            const hops = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / PAINT_HOP));
            for (let hop = 1; hop <= hops; hop++) {
              const hit = document
                .elementFromPoint(from.x + ((x - from.x) * hop) / hops, from.y + ((y - from.y) * hop) / hops)
                ?.closest<HTMLElement>("[data-step]");
              const place = hit && surface.contains(hit) ? grid.placeOf(hit) : null;
              if (!place || place.col >= stepsOf(context.options())) continue;
              const key = `${place.row}:${place.col}`;
              if (key === last) continue;
              last = key;
              crossed.push({ row: place.row, col: place.col });
            }
            from = { x, y };
            // One change for the whole frame, so an app that holds the value never loses a step.
            if (crossed.length > 0) setSteps(crossed, paint, "paint", moveEvent);
          },
          onEnd: () => {
            stopPaint = undefined;
            context.store.set({ painting: false });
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
        "data-painting": state.painting ? "" : undefined,
      }),
    }),
    grid: slot({
      role: "grid",
      keys: { none: "The cells handle the keys: each one moves through the grid and changes its step." },
      attrs: (state) => ({
        "aria-rowcount": String(state.tracks.length),
        "aria-colcount": String(state.steps + 2),
        "aria-disabled": state.disabled ? "true" : undefined,
      }),
    }),
    cell: slot<{ id: string; row: number; col: number }>({
      role: "gridcell",
      focus: "roving",
      props: { id: "string", row: "number", col: "number" },
      attrs: (state, { props, api }) => {
        const track = state.tracks[props.row];
        const char = (track ? state.value[track.id]?.[props.col] : ".") ?? ".";
        return {
          tabindex: api.grid.tabIndex(state, props),
          "aria-colindex": String(props.col + 2),
          "aria-disabled": state.disabled ? "true" : undefined,
          "data-step": "",
          "data-on": char !== "." ? "" : undefined,
          "data-accent": char === "X" ? "" : undefined,
          "data-playing": state.playingStep === props.col + 1 ? "" : undefined,
          "data-active": api.grid.isActive(state, props) ? "" : undefined,
          style: "user-select:none;-webkit-user-select:none",
        };
      },
      on: {
        // Focus that arrives another way, like a screen reader's cursor, moves the tab stop with it.
        focus: (_event, { api, props }) => api.sync(props),
        keydown: (event, { api, props }) => api.cellKeydown(event as KeyboardEvent, props),
        pointerdown: (event, { api, props, el }) => {
          if (el) api.pointerdown(event as PointerEvent, props, el as HTMLElement);
        },
      },
      bind: (el, { api, props }) => api.grid.bind(el as HTMLElement, props),
    }),
    clear: slot<{ id: string; row: number; col: number }>({
      role: "button",
      focus: "roving",
      props: { id: "string", row: "number", col: "number" },
      press: ({ api, props }, event) => api.clear(props.row, event),
      attrs: (state, { props, api }) => ({
        type: "button",
        tabindex: api.grid.tabIndex(state, props),
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-clear": "",
        "data-active": api.grid.isActive(state, props) ? "" : undefined,
      }),
      on: {
        focus: (_event, { api, props }) => api.sync(props),
        keydown: (event, { api }) => {
          api.grid.keydown(event as KeyboardEvent);
        },
      },
      bind: (el, { api, props }) => api.grid.bind(el as HTMLElement, props),
    }),
  }),
  agent: {
    actions: ["setStep", "setTrack", "clearTrack"],
  },
});

type SequencerState = {
  value: StepSequencerPattern;
  tracks: StepSequencerTrack[];
  steps: number;
  playingStep: number | null;
  disabled: boolean;
  active: GridCell | null;
  painting: boolean;
};

export type StepSequencerProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible name of the sequencer; without one, `aria-label` or the default "Step sequencer" names it. */
  label?: ReactNode;
  /** The rows, top to bottom. */
  tracks: readonly StepSequencerTrack[];
  /** Steps in each row, from 1 to 64. Default: 16 */
  steps?: number;
  /** Controlled pattern: each track's steps as `.` off, `x` on, `X` accent, keyed by track id. */
  value?: StepSequencerPattern;
  /** Initial uncontrolled pattern. Default: every step off */
  defaultValue?: StepSequencerPattern;
  /** The step playing now, counted from 0, from the app's clock; `null` when stopped. */
  playhead?: number | null;
  /** Disables the grid for people and agents; arrows still move through it. Default: false */
  disabled?: boolean;
  /** Plays a tick when a person turns a step on, accents it, or turns it off. Default: false */
  sound?: boolean;
  /** Called with the whole pattern each time a step or track changes; cancel to refuse it. */
  onValueChange?: (value: StepSequencerPattern, details: ChangeDetails<SequencerReason>) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof stepSequencerMessages>;
};

/**
 * A drum-machine grid of tracks by steps. A press turns a step on, then
 * accents it, then turns it off, and a drag paints that state across steps.
 * One Tab stop and arrow keys reach every step and each track's clear
 * button. The app owns the clock and passes the playing step back.
 */
export function StepSequencer({
  label,
  tracks,
  steps,
  value,
  defaultValue,
  playhead = null,
  disabled = false,
  sound = false,
  onValueChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: StepSequencerProps) {
  const t = useMessages("step-sequencer", stepSequencerMessages, labels);
  const { reduced } = useMotionPresets();
  const labelId = useId();
  const hintId = useId();
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.8 });

  const handle = usePrimitive(sequencerPrimitive, {
    tracks,
    steps,
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    playhead,
    disabled,
    onValueChange,
    onStepSound: (char: StepChar) => playTick({ pitch: char === "X" ? 1.35 : char === "x" ? 1.1 : 0.8 }),
  });
  const named = label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? t("name") };

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ...named,
      className: cn("group/sequencer flex w-fit max-w-full flex-col gap-2", disabled && "opacity-45", className),
      children: (state: SequencerState) => (
        <>
          {label ? (
            <span id={labelId} className="truncate text-sm font-medium text-foreground/80">
              {label}
            </span>
          ) : null}
          <StepScroller>
            <div data-step-grid="" className="relative w-max">
              <StepLeds steps={state.steps} playing={state.playingStep} reduced={reduced} />
              <GridPart named={named} hintId={hintId}>
                {state.tracks.map((track, row) => {
                  const pattern = state.value[track.id] ?? "";
                  const empty = !/[xX]/.test(pattern);
                  return (
                    // biome-ignore lint/a11y/useFocusableInteractive: a row holds focusable cells and takes no focus itself.
                    // biome-ignore lint/a11y/useSemanticElements: a grid row inside a div grid, as ARIA's grid pattern lays out.
                    <div key={track.id} role="row" aria-rowindex={row + 1} className="flex items-center gap-1">
                      {/* biome-ignore lint/a11y/useSemanticElements: the track name heads its grid row. */}
                      {/* biome-ignore lint/a11y/useFocusableInteractive: a row header names the row and takes no focus. */}
                      <div
                        role="rowheader"
                        aria-colindex={1}
                        className="sticky left-0 z-10 flex h-8 w-16 shrink-0 items-center pr-2 text-sm text-foreground/80 group-data-[scrolls]/scroller:bg-card"
                      >
                        <span className="truncate">{track.name}</span>
                      </div>
                      {Array.from({ length: state.steps }, (_, col) => (
                        <StepCell
                          // biome-ignore lint/suspicious/noArrayIndexKey: a step's place is its identity.
                          key={col}
                          row={row}
                          col={col}
                          char={(pattern[col] ?? ".") as StepChar}
                          label={t(pattern[col] === "X" ? "stepAccent" : pattern[col] === "x" ? "stepOn" : "stepOff", { step: col + 1 })}
                          beatStart={col > 0 && col % 4 === 0}
                          hintId={hintId}
                        />
                      ))}
                      {/* biome-ignore lint/a11y/useSemanticElements: the clear button's cell in the grid row. */}
                      {/* biome-ignore lint/a11y/useFocusableInteractive: the button inside the cell takes focus. */}
                      <div role="gridcell" aria-colindex={state.steps + 2} className="ml-1 shrink-0">
                        <ClearButton row={row} col={state.steps} label={t("clear", { track: track.name })} hidden={empty} />
                      </div>
                    </div>
                  );
                })}
              </GridPart>
            </div>
          </StepScroller>
          <span id={hintId} hidden>
            {t("hint")}
          </span>
        </>
      ),
    },
    "div",
  );
}

/** The box the grid scrolls in; it knows when the steps are wider than it, so a swipe scrolls there and paints elsewhere. */
function StepScroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setScrolls(overflows(box));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} data-scrolls={scrolls ? "" : undefined} className="group/scroller max-w-full overflow-x-auto overscroll-x-contain pb-1">
      {children}
    </div>
  );
}

function GridPart({ named, hintId, children }: { named: Record<string, string | undefined>; hintId: string; children: ReactNode }) {
  return usePart(
    sequencerPrimitive,
    "grid",
    {},
    {
      ...named,
      "aria-describedby": hintId,
      className: "flex flex-col",
      children,
    },
    "div",
  );
}

/** The LEDs above the steps: one a step, larger on each beat, lit where the playhead is, with a short fade behind it. */
function StepLeds({ steps, playing, reduced }: { steps: number; playing: number | null; reduced: boolean }) {
  return (
    <div aria-hidden="true" className="flex h-3 items-center gap-1">
      {/* The names' column, so each light sits over its step and slides under the names with it. */}
      <span className="sticky left-0 z-10 h-full w-16 shrink-0 group-data-[scrolls]/scroller:bg-card" />
      {Array.from({ length: steps }, (_, col) => {
        const lit = playing === col + 1;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a step's place is its identity.
            key={col}
            className={cn("grid w-7 shrink-0 place-items-center", col > 0 && col % 4 === 0 && "ml-1.5")}
          >
            <span
              className={cn(
                "block rounded-full",
                col % 4 === 0 ? "size-1.5" : "size-1",
                lit ? "bg-fader-accent shadow-[0_0_6px_0_var(--color-fader-accent)]" : col % 4 === 0 ? "bg-foreground/25" : "bg-foreground/12",
                // The light falls off slowly once the playhead passes, like a lamp; it switches at once under reduced motion.
                !reduced && !lit && "transition-[background-color,box-shadow] duration-300 ease-out",
              )}
            />
          </span>
        );
      })}
    </div>
  );
}

function StepCell({
  row,
  col,
  char,
  label,
  beatStart,
  hintId,
}: {
  row: number;
  col: number;
  char: StepChar;
  label: string;
  beatStart: boolean;
  hintId: string;
}) {
  return usePart(
    sequencerPrimitive,
    "cell",
    { id: `${row}:${col}`, row, col },
    {
      "aria-label": label,
      "aria-describedby": hintId,
      className: cn(
        "group/step relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border",
        "touch-none group-data-[scrolls]/scroller:touch-manipulation",
        beatStart && "ml-1.5",
        "border-border bg-surface-2",
        "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong",
        "data-[on]:border-transparent",
        // Each shade is chosen here, not by competing variants, so an accent is always the strongest.
        char === "X" ? "data-[on]:bg-foreground data-[playing]:data-[on]:bg-foreground" : "data-[on]:bg-foreground/50",
        // The playing column brightens; a step that fires lifts a touch.
        "data-[playing]:border-foreground/25 data-[playing]:bg-surface-3",
        "data-[playing]:data-[on]:scale-[1.08] motion-reduce:data-[playing]:data-[on]:scale-100",
        char === "x" && "data-[playing]:data-[on]:bg-foreground/75",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "group-data-[disabled]/sequencer:cursor-not-allowed",
      ),
      children:
        char === "X" ? (
          // An accent carries a mark of its own, so it reads without its shade.
          <span aria-hidden="true" className="size-2 rotate-45 rounded-[2px] bg-background" />
        ) : null,
    },
    "div",
  );
}

function ClearButton({ row, col, label, hidden }: { row: number; col: number; label: string; hidden: boolean }) {
  return usePart(
    sequencerPrimitive,
    "clear",
    { id: `${row}:${col}`, row, col },
    {
      "aria-label": label,
      className: cn(
        "grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground",
        "transition-[color,background-color,opacity] duration-150 hover:bg-surface-2 hover:text-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent",
        hidden && "opacity-0",
      ),
      // Hidden, not removed, so the row keeps its width when a track empties.
      style: hidden ? { visibility: "hidden" as const } : undefined,
      children: (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round">
          <path d="M4.5 4.5 L11.5 11.5 M11.5 4.5 L4.5 11.5" />
        </svg>
      ),
    },
    "button",
  );
}
