"use client";

import { bindDrag, type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { decimalsOf, roundTo, stepFromKey } from "@ui-sdk/core/number";
import { createParts } from "@ui-sdk/react/primitive";
import { ChevronsLeftRight } from "lucide-react";
import { type ComponentProps, type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { detentSound } from "@/lib/sounds/detent";
import { notchSound } from "@/lib/sounds/notch";
import { cn } from "@/lib/utils";

/** Default English labels for DiffSlider. */
export const diffSliderMessages = {
  handle: "Comparison position",
  before: "Before",
  after: "After",
  valueText: "{before} {beforeShare}%, {after} {afterShare}%",
};

/** The centre, where the handle stops with a detent. */
const CENTRE = 50;

/** A corner tag hides when its side is narrower than this share of the width. */
const TAG_HIDE_AT = 12;
const TAG_CLASS =
  "pointer-events-none absolute top-2 rounded-full border border-border bg-card/85 px-2 py-0.5 text-[11px] font-medium text-muted-foreground backdrop-blur-sm transition-opacity duration-150 motion-reduce:transition-none";

/** Closest the knob's centre gets to an edge: half the knob plus its focus ring. */
const KNOB_INSET = 21;

/**
 * The position as one CSS number. The reveal, the line and the knob all read
 * it, so a glide moves them together and the knob never leaves the line.
 */
const POSITION_VAR = "--diff-position";
const POSITION = `calc(var(${POSITION_VAR}) * 1%)`;

/**
 * Registers the position as a number, so a transition can animate it. A
 * browser without `CSS.registerProperty` still moves, just without the glide.
 */
function registerPosition() {
  if (typeof CSS === "undefined" || typeof CSS.registerProperty !== "function") return;
  try {
    CSS.registerProperty({ name: POSITION_VAR, syntax: "<number>", inherits: true, initialValue: "50" });
  } catch {
    // Already registered by another slider on the page.
  }
}

type DiffReason = "drag" | "keyboard" | "input";

type DiffPrimitiveOptions = {
  value?: number;
  defaultValue?: number;
  step?: number;
  snapThreshold?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<DiffReason>) => void;
  onTick?: (tick: "notch" | "detent") => void;
  valueText?: (value: number) => string;
};

const clampShare = (value: number) => Math.min(100, Math.max(0, value));

const diffSliderPrimitive = definePrimitive({
  name: "diff-slider",
  options: {
    value: "number",
    defaultValue: "number",
    step: "number",
    snapThreshold: "number",
    disabled: "boolean",
    onValueChange: "callback",
    onTick: "callback",
    valueText: "value",
  },
  controlled: ["value", "disabled"],
  state: (options: DiffPrimitiveOptions) => ({
    value: clampShare(options.value ?? options.defaultValue ?? CENTRE),
    disabled: Boolean(options.disabled),
    dragging: false,
    // True while focus came from a press, so a mouse drag shows no focus ring.
    pressed: false,
  }),
  sync: (options: DiffPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: clampShare(options.value) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let stopDrag: (() => void) | undefined;
    context.onDestroy(() => stopDrag?.());

    const stepOf = () => {
      const { step = 1 } = context.options();
      return step > 0 ? step : 1;
    };

    // The one change path for the pointer, the keys and an agent: the same
    // bounds and the same disabled rule. Only a person's input ticks.
    const commit = (next: number, reason: DiffReason, event?: Event) => {
      if (context.options().disabled) throw new Error("Diff slider is disabled.");
      const previous = context.store.get().value;
      // Two decimals, or as many as the Alt step needs when `step` is finer.
      const value = roundTo(clampShare(next), Math.max(2, decimalsOf(stepOf()) + 1));
      if (value === previous) return value;
      change("value", value, { reason, event });
      if (reason !== "input") {
        context.options().onTick?.(value === CENTRE || value === 0 || value === 100 ? "detent" : "notch");
      }
      return value;
    };

    // A pointer within `snapThreshold` of the centre lands on it.
    const fromPointer = (x: number, root: HTMLElement) => {
      const box = root.getBoundingClientRect();
      if (box.width <= 0) return context.store.get().value;
      const raw = ((x - box.left) / box.width) * 100;
      const { snapThreshold = 2.5 } = context.options();
      if (Math.abs(raw - CENTRE) <= snapThreshold) return CENTRE;
      return Math.round(raw / stepOf()) * stepOf();
    };

    return {
      /** Moves the handle to a share of the width from 0 (all after) to 100 (all before). */
      setValue: (value: number) => {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
          if (context.options().disabled) throw new Error("Diff slider is disabled.");
          throw new Error(`Diff slider takes a position from 0 to 100, not ${String(value)}.`);
        }
        return commit(value, "input");
      },
      /** Moves the handle back to the centre. */
      reset: () => commit(CENTRE, "input"),
      valueText: (value: number) => context.options().valueText?.(value),
      /** Focus left: the next focus decides again whether to show the ring. */
      blur: () => {
        if (context.store.get().pressed) context.store.set({ pressed: false });
      },
      keydown: (event: KeyboardEvent) => {
        // A key outside a drag means the keyboard is in use, so the ring is back.
        const state = context.store.get();
        if (state.pressed && !state.dragging) context.store.set({ pressed: false });
        if (context.options().disabled) return;
        const move = stepFromKey(event, { orientation: "horizontal" });
        if (!move) return;
        event.preventDefault();
        const current = context.store.get().value;
        if (move.bound) {
          commit(move.bound === "min" ? 0 : 100, "keyboard", event);
          return;
        }
        const size = move.size === "large" ? 10 : move.size === "small" ? stepOf() / 10 : stepOf();
        let next = current + move.direction * size;
        // A step that would cross the centre stops on it first, like a detent.
        if ((current < CENTRE && next > CENTRE) || (current > CENTRE && next < CENTRE)) next = CENTRE;
        commit(next, "keyboard", event);
      },
      pointerdown: (event: PointerEvent, root: HTMLElement) => {
        if (event.button !== 0 || context.options().disabled) return;
        event.preventDefault();
        context.store.set({ pressed: true });
        root.querySelector<HTMLElement>("[data-diff-handle]")?.focus();
        commit(fromPointer(event.clientX, root), "drag", event);
        stopDrag?.();
        context.store.set({ dragging: true });
        stopDrag = bindDrag(root, event, {
          onMove: ({ x, event: moveEvent }) => {
            commit(fromPointer(x, root), "drag", moveEvent);
          },
          onEnd: () => {
            stopDrag = undefined;
            context.store.set({ dragging: false });
          },
        });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ value: state.value, dragging: state.dragging, disabled: state.disabled }),
      attrs: (state) => ({
        "data-dragging": state.dragging ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (el) api.pointerdown(event as PointerEvent, el as HTMLElement);
        },
      },
    }),
    handle: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"],
      attrs: (state, { api }) => ({
        tabindex: "0",
        "aria-valuenow": String(state.value),
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuetext": api.valueText(state.value),
        "aria-orientation": "horizontal",
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-diff-handle": "",
        "data-pressed": state.pressed ? "" : undefined,
      }),
      on: {
        focusout: (_event, { api }) => api.blur(),
        keydown: (event, { api }) => api.keydown(event as KeyboardEvent),
      },
    }),
  }),
  agent: {
    actions: ["setValue", "reset"],
  },
});

const { Root: DiffRoot, Handle: DiffHandle } = createParts(diffSliderPrimitive, {
  root: "div",
  handle: "div",
});

export type DiffSliderProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Content shown on the left of the handle, such as the original image. */
  before: ReactNode;
  /** Content shown on the right of the handle, such as the edited image. */
  after: ReactNode;
  /** Controlled handle position as a percentage of the width, 0 to 100. */
  value?: number;
  /** Initial uncontrolled handle position. Default: 50 */
  defaultValue?: number;
  /** Arrow-key step in percent, and the grid a drag lands on. Alt moves a tenth of it; Shift and Page Up or Page Down move 10. Default: 1 */
  step?: number;
  /** Distance in percent from the centre within which a drag snaps to it. Default: 2.5 */
  snapThreshold?: number;
  /** Refuses drags, keys, and agent changes while keeping focus. Default: false */
  disabled?: boolean;
  /** Show the Before and After corner tags. Default: true */
  showLabels?: boolean;
  /** Play a detent at the centre and ends and soft notches while moving. Default: false */
  sound?: boolean;
  /** Callback fired with the new position and its change details. */
  onValueChange?: (value: number, details: ChangeDetails<DiffReason>) => void;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof diffSliderMessages>;
};

/**
 * Before and after comparison with a draggable handle, arrow-key stepping, a
 * tactile snap detent at the centre, and UI SDK agent actions.
 */
export function DiffSlider({
  before,
  after,
  value,
  defaultValue,
  step = 1,
  snapThreshold = 2.5,
  disabled = false,
  showLabels = true,
  sound = false,
  onValueChange,
  labels,
  className,
  ...props
}: DiffSliderProps) {
  const t = useMessages("diff-slider", diffSliderMessages, labels);
  const { reduced } = useMotionPresets();
  const playDetent = useSound(detentSound, { enabled: sound });
  const playNotch = useSound(notchSound, { enabled: sound, volume: 0.5 });
  const lastNotchRef = useRef(0);
  useEffect(registerPosition, []);

  return (
    <DiffRoot
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      step={step}
      snapThreshold={snapThreshold}
      disabled={disabled}
      onValueChange={onValueChange}
      onTick={(tick) => {
        if (!sound) return;
        if (tick === "detent") {
          playDetent();
          return;
        }
        // A fast drag fires many notches a frame; one every 28 ms stays crisp.
        const now = performance.now();
        if (now - lastNotchRef.current < 28) return;
        lastNotchRef.current = now;
        playNotch();
      }}
      valueText={(share) =>
        t("valueText", {
          before: t("before"),
          after: t("after"),
          beforeShare: Math.round(share),
          afterShare: Math.round(100 - share),
        })
      }
      className={cn(
        "group relative isolate aspect-[16/10] w-full touch-pan-y select-none overflow-hidden rounded-xl border border-border bg-card",
        "data-[disabled]:opacity-60",
        className,
      )}
    >
      {(state) => {
        // Transform only: the before layer slides in from the left while its
        // content slides the other way, so the picture itself never moves.
        const animate = !state.dragging && !reduced;
        const position = {
          [POSITION_VAR]: state.value,
          transition: animate
            ? `${POSITION_VAR} var(--spring-swap-duration, 200ms) var(--spring-swap, ease-out)`
            : undefined,
        } as CSSProperties;
        return (
          <div className="absolute inset-0" style={position}>
            <div className="absolute inset-0" aria-hidden="true">
              {after}
            </div>
            <div
              className="absolute inset-0 overflow-hidden"
              aria-hidden="true"
              style={{ transform: `translateX(calc(${POSITION} - 100%))` }}
            >
              <div className="absolute inset-0" style={{ transform: `translateX(calc(100% - ${POSITION}))` }}>
                {before}
              </div>
            </div>
            {showLabels ? (
              <>
                {/* A tag fades out once its own side is almost covered, so it
                    never names the other picture. */}
                <span
                  aria-hidden="true"
                  className={cn(TAG_CLASS, "left-2", state.value < TAG_HIDE_AT && "opacity-0")}
                >
                  {t("before")}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(TAG_CLASS, "right-2", state.value > 100 - TAG_HIDE_AT && "opacity-0")}
                >
                  {t("after")}
                </span>
              </>
            ) : null}
            <div className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${POSITION})` }}>
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px -translate-x-1/2 bg-foreground/70" />
              {/* The line goes all the way to the edge; the knob stops short of
                  it so the frame never cuts the knob or its focus ring. The
                  shift is worked out from the same number on every frame. */}
              <span
                className="absolute inset-0"
                style={{
                  transform: `translateX(calc(clamp(${KNOB_INSET}px, ${POSITION}, 100% - ${KNOB_INSET}px) - ${POSITION}))`,
                }}
              >
                <DiffHandle
                  aria-label={t("handle")}
                  className={cn(
                    "pointer-events-auto absolute top-1/2 left-0 inline-flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-border-strong bg-card text-foreground shadow-sm",
                    "transition-[scale,background-color] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                    "group-data-[dragging]:scale-95 motion-reduce:scale-100",
                    // The ring is for the keyboard: a press that takes focus shows none,
                    // here or from a page-wide focus rule.
                    "data-[pressed]:outline-none [&:focus-visible:not([data-pressed])]:outline-2 [&:focus-visible:not([data-pressed])]:outline-offset-2 [&:focus-visible:not([data-pressed])]:outline-ring",
                    "aria-disabled:cursor-not-allowed",
                  )}
                >
                  <ChevronsLeftRight className="size-4" aria-hidden="true" />
                </DiffHandle>
              </span>
            </div>
          </div>
        );
      }}
    </DiffRoot>
  );
}
