"use client";

import { bindPersistentLayer, definePrimitive, dispatch, supportsTopLayer } from "@ui-sdk/core";
import type { AgentAction, createAgent } from "@ui-sdk/react/agent";
import { elementOf, type ObservedChange } from "@ui-sdk/react/observe";
import { createParts } from "@ui-sdk/react/primitive";
import {
  AnimatePresence,
  animate,
  cancelFrame,
  frame,
  type MotionValue,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EASE_OUT, SPRING_LAYOUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for AgentCursor. */
export const agentCursorMessages = {
  regionLabel: "Agent cursor",
  set: "Set {label} to {value}",
  turnedOn: "Turned on {label}",
  turnedOff: "Turned off {label}",
  opened: "Opened {label}",
  closed: "Closed {label}",
  unfolded: "Unfolded {label}",
  folded: "Folded {label}",
  cleared: "Cleared {label}",
  filled: "Filled in {label}",
  changed: "Changed {label}",
  press: "Press {label}",
  pressed: "Pressed {label}",
  pressIn: "Press “{button}” in {label}",
  pressedIn: "Pressed “{button}” in {label}",
  change: "Change {label}",
  step: "{action} on {label}",
  privateControl: "a private control",
};

/** The part of the `createAgent()` bridge the cursor listens to. */
export type AgentCursorBridge = Pick<ReturnType<typeof createAgent>, "snapshot" | "subscribe">;

type AllowContext = {
  /** Aborts when the step stops waiting, because the turn was stopped or nobody answered in time. */
  signal: AbortSignal;
};

type Allow = (step: AgentAction, context: AllowContext) => boolean | Promise<boolean>;

/** Where a step is: waiting for `allow`, let through, turned down, or, for a press, done. */
type StepPhase = "asked" | "allowed" | "refused" | "pressed";

type StepEvent = {
  phase: StepPhase;
  step: AgentAction;
  /** The button the agent pressed, once it has. */
  button?: HTMLElement;
};

/** The `allow` callback `allowWithCursor` returns. Give it to the bridge and to the cursor's `steps`. */
export type AgentCursorAllow = Allow & {
  /** Calls the listener as each step is asked about, answered, and pressed. Returns the unsubscribe function. */
  subscribe: (listener: (event: StepEvent) => void) => () => void;
};

/** Whether UI SDK puts this event down to the agent, read from the details it gives any callback. */
function isByAgent(event: Event) {
  let by = "";
  const onPress = (_value: null, { source }: { source: string }) => {
    by = source;
  };
  dispatch({ options: () => ({ onPress }) }, "onPress", null, { reason: "press", event });
  return by === "agent";
}

/**
 * Wraps the `allow` callback of `createAgent` so `AgentCursor` sees every step,
 * also a press, which changes no value. It only watches: the rule you pass
 * decides, and gets the step and its signal as they came. Without a rule, it
 * answers as a bridge without `allow` does, so a step on a control marked with
 * `data-agent-confirm` still fails because it needs a person.
 */
export function allowWithCursor(allow?: Allow): AgentCursorAllow {
  const listeners = new Set<(event: StepEvent) => void>();
  let forget = () => {};

  const tell = (event: StepEvent) => {
    for (const listener of listeners) {
      try {
        listener(event);
      } catch (error) {
        // A broken listener is reported, and never reaches the step's answer.
        queueMicrotask(() => {
          throw error;
        });
      }
    }
  };

  const decide: Allow = (step, context) => {
    if (allow) return allow(step, context);
    if (step.confirm === undefined) return true;
    const what = step.action === "press" ? `press "${step.label ?? step.component}"` : "make this change";
    throw new Error(`Needs a person: "${step.confirm}". Ask them to ${what} themselves.`);
  };

  const watched: Allow = (step, context) => {
    // Steps run one at a time, so a press still expected here never happened.
    forget();
    const { signal } = context;
    const stop = () => {
      signal.removeEventListener("abort", refuse);
      document.removeEventListener("click", onClick, true);
      forget = () => {};
    };
    const refuse = () => {
      stop();
      tell({ phase: "refused", step });
    };
    // A yes is not the press yet: `registerTools` may ask a rule of its own
    // after this one, and the button can be disabled by then. The click is.
    const onClick = (event: MouseEvent) => {
      if (!isByAgent(event)) return;
      stop();
      tell({ phase: "pressed", step, button: event.target instanceof HTMLElement ? event.target : undefined });
    };
    let answered = false;
    const settle = (allowed: boolean) => {
      if (answered || signal.aborted) return;
      answered = true;
      if (!allowed) {
        refuse();
        return;
      }
      if (step.action === "press") document.addEventListener("click", onClick, true);
      tell({ phase: "allowed", step });
    };

    forget = stop;
    signal.addEventListener("abort", refuse, { once: true });
    tell({ phase: "asked", step });
    try {
      const answer = decide(step, context);
      if (typeof answer === "boolean") settle(answer);
      else Promise.resolve(answer).then(settle, () => settle(false));
      return answer;
    } catch (error) {
      settle(false);
      throw error;
    }
  };

  return Object.assign(watched, {
    subscribe: (listener: (event: StepEvent) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  });
}

type AgentCursorPrimitiveOptions = {
  active: boolean;
  target: string | null;
  activity: string | null;
};

// Read-only for an agent: what the cursor points at and says right now. The
// root is the one live region, and it stays mounted while the visuals come and
// go, since a screen reader only hears text change in a region it already knows.
const agentCursorPrimitive = definePrimitive({
  name: "agent-cursor",
  options: { active: "boolean", target: "value", activity: "value" },
  controlled: ["active", "target", "activity"],
  state: (options: AgentCursorPrimitiveOptions) => ({ ...options }),
  sync: (options: AgentCursorPrimitiveOptions) => ({
    active: options.active,
    target: options.target,
    activity: options.activity,
  }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      role: "status",
      attrs: (state) => ({
        "aria-live": "polite",
        "aria-atomic": "true",
        "data-active": state.active ? "" : undefined,
      }),
      // The top layer keeps the cursor over open dialogs and out of reach of a
      // transformed or clipping ancestor, with no portal. Without it, the root
      // stays a fixed box in the page.
      bind: (el) => {
        if (!supportsTopLayer()) return;
        el.popover = "manual";
        el.showPopover();
        const release = bindPersistentLayer(el);
        return () => {
          release();
          if (el.isConnected) el.hidePopover();
        };
      },
    }),
  }),
  agent: { actions: [] },
});

const { Root: AgentCursorRoot } = createParts(agentCursorPrimitive, { root: "div" });

/** One thing the agent did, in the words the tag shows. */
type CursorStep = {
  id: number;
  ref: string;
  key: string;
  value: unknown;
  previous: unknown;
  target: string;
  text: string;
  element: HTMLElement | null;
  /** The button a press landed on. */
  button?: HTMLElement;
  /** The step has no answer yet, so the cursor stays and claims nothing. */
  waiting?: boolean;
};

/** Wait before showing a change, so a list that opens and closes around a choice counts once. */
const SETTLE_MS = 60;
/**
 * How long an unmarked value step may wait for `allow` before the cursor points
 * at it. Under this the app is only pacing the agent, and the change speaks for itself.
 */
const LONG_WAIT_MS = 1000;
/** How long the cursor stays on a control while more changes wait. */
const DWELL_MS = 640;
/** The shortest stay, reached when many changes wait. */
const MIN_DWELL_MS = 260;
/** Longest value the tag and the announcement quote, in characters. */
const MAX_VALUE_LENGTH = 60;
/** Gap between a control and the ring around it, px. */
const RING_GAP = 5;
/** How far from its first target the cursor starts, px. */
const ENTER_OFFSET = 28;
/** Room the tag needs beside and below the tip before it flips to the other side, px. */
const TAG_ROOM = { x: 290, y: 64 };

type Translate = ReturnType<typeof useMessages<typeof agentCursorMessages>>;

function short(text: string) {
  return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH - 1).trimEnd()}…` : text;
}

/** The label of a list's value, such as "Europe" for "eu", or the value itself. */
function valueText(change: ObservedChange, agent: AgentCursorBridge) {
  const values = Array.isArray(change.value) ? change.value : [change.value];
  if (!values.every((value) => typeof value === "string" || typeof value === "number")) return undefined;
  const items = values.some((value) => typeof value === "string")
    ? agent.snapshot().find((entry) => entry.ref === change.ref)?.items
    : undefined;
  const text = values
    .map((value) => items?.find((item) => item.value === value)?.label ?? String(value))
    .join(", ");
  return short(text);
}

function describeChange(change: ObservedChange, label: string, agent: AgentCursorBridge, t: Translate) {
  const { key, value } = change;
  if (value === "[redacted]") return t("filled", { label });
  if (typeof value === "boolean") {
    if (key === "open") return t(value ? "opened" : "closed", { label });
    if (key === "expanded") return t(value ? "unfolded" : "folded", { label });
    // Paused is the off state, so it reads the other way round.
    const on = key === "paused" ? !value : value;
    return t(on ? "turnedOn" : "turnedOff", { label });
  }
  if (key !== "value") return t("changed", { label });
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
    return t("cleared", { label });
  }
  if (typeof value === "number") return t("set", { label, value });
  const text = valueText(change, agent);
  return text === undefined ? t("changed", { label }) : t("set", { label, value: text });
}

/** Actions that change state, which the bridge reports once it happened. */
const REPORTED_ACTION = /^(set[A-Z]|(open|close)$)/;

/**
 * Words for a step itself, before it runs or when it changes no state. Never
 * quotes a value the step carries, nor the text of a button in a private region.
 */
function describeStep({ step, button, phase }: StepEvent, t: Translate) {
  const { action, args, component, label = component.replaceAll("-", " ") } = step;
  const element = button ?? (elementOf(step.ref) as HTMLElement | undefined);
  if (action !== "press") {
    const words = action.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
    return {
      target: label,
      text: REPORTED_ACTION.test(action)
        ? t("change", { label })
        : t("step", { action: words.charAt(0).toUpperCase() + words.slice(1), label }),
    };
  }
  const done = phase === "pressed";
  const target = element?.closest("[data-agent-secret]") ? t("privateControl") : label;
  const marked = element?.closest("[data-agent-secret]") || element?.querySelector("[data-agent-secret], [data-agent-hidden]");
  // The agent may name a button loosely. Once pressed, the button's own words count.
  const asked = typeof args[0] === "string" && !marked ? args[0] : "";
  const own = asked && button ? (button.getAttribute("aria-label") ?? button.textContent ?? "") : asked;
  const name = short(own.replace(/\s+/g, " ").trim());
  const text = name && name.toLowerCase() !== label.toLowerCase()
    ? t(done ? "pressedIn" : "pressIn", { button: name, label })
    : t(done ? "pressed" : "press", { label: target });
  return { target, text };
}

/**
 * The element to point at. `elementOf` gives a component's root or its first
 * part, and for a labelled Select the first part is the label, so a label hands
 * over to the control it names.
 */
function targetElement(ref: string, button?: HTMLElement): HTMLElement | null {
  if (button?.isConnected && button.checkVisibility?.() !== false) return button;
  const found = elementOf(ref) as HTMLElement | undefined;
  if (!found?.isConnected) return null;
  let element = found;
  if (found instanceof HTMLLabelElement && found.control) element = found.control;
  else if (found.id && found.dataset.slot?.endsWith("label")) {
    const named = document.querySelector<HTMLElement>(
      `button[aria-labelledby~="${CSS.escape(found.id)}"], [role="combobox"][aria-labelledby~="${CSS.escape(found.id)}"]`,
    );
    element = named ?? found;
  }
  return element.checkVisibility?.() === false ? null : element;
}

/** Adds a change to the waiting ones, folding it into the last when both belong to one action. */
function enqueue(queue: CursorStep[], step: CursorStep) {
  const last = queue.at(-1);
  if (!last || last.ref !== step.ref) {
    queue.push(step);
    return;
  }
  if (last.key === "press" || last.key === "step") {
    // What opens or closes with a press is part of it. A value says more than the press that set it.
    if (step.key === "open") return;
    if ((step.key !== "press" && step.key !== "step") || step.text === last.text) queue.pop();
    queue.push(step);
    return;
  }
  // A list that closes after its value was chosen is part of the choice.
  if (step.key === "open" && step.value === false && last.key !== "open") return;
  if (last.key !== step.key && last.key !== "open") {
    queue.push(step);
    return;
  }
  queue.pop();
  if (last.key !== step.key) queue.push(step);
  // Opened and closed again before anyone could see it: nothing happened.
  else if (!Object.is(last.previous, step.value)) queue.push({ ...step, previous: last.previous });
}

/** Follows the agent's changes one at a time, however fast they arrive. */
function useAgentSteps(
  agent: AgentCursorBridge | null | undefined,
  steps: AgentCursorAllow | null | undefined,
  hideAfter: number,
  describe: AgentCursorProps["describe"],
  t: Translate,
) {
  const [step, setStep] = useState<CursorStep | null>(null);
  const latest = useRef({ hideAfter, describe, t });
  useEffect(() => {
    latest.current = { hideAfter, describe, t };
  });

  useEffect(() => {
    if (!agent) return;
    const queue: CursorStep[] = [];
    let count = 0;
    let shownAt = Number.NEGATIVE_INFINITY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pumping = false;
    let shown: CursorStep | null = null;
    /** The step `allow` was last asked about, until it runs or is refused. */
    let asked: CursorStep | null = null;
    let askTimer: ReturnType<typeof setTimeout> | undefined;

    const show = (next: CursorStep | null) => {
      shown = next;
      // Nothing on screen needs its time, so the next step can show at once.
      if (!next) shownAt = Number.NEGATIVE_INFINITY;
      setStep(next);
    };
    const rest = () => {
      clearTimeout(timer);
      timer = setTimeout(() => show(null), latest.current.hideAfter);
    };
    const schedule = () => {
      if (pumping) return;
      pumping = true;
      clearTimeout(timer);
      const dwell = Math.max(MIN_DWELL_MS, DWELL_MS / Math.max(1, queue.length));
      timer = setTimeout(pump, Math.max(SETTLE_MS, shownAt + dwell - performance.now()));
    };
    const pump = () => {
      pumping = false;
      const next = queue.shift();
      if (next) {
        shownAt = performance.now();
        show({ ...next, element: targetElement(next.ref, next.button) });
        if (queue.length > 0) {
          schedule();
          return;
        }
        // Stays on the control until the step is answered.
        if (next.waiting) return;
      }
      rest();
    };
    const add = (next: CursorStep) => {
      enqueue(queue, next);
      if (queue.length > 0) schedule();
    };

    /** Ends the wait for the step that was asked about, and says whether the cursor is on it. */
    const settleAsked = () => {
      clearTimeout(askTimer);
      if (!asked) return false;
      const at = queue.indexOf(asked);
      if (at >= 0) queue.splice(at, 1);
      return shown?.id === asked.id && !pumping;
    };
    const onStep = (event: StepEvent) => {
      const { phase, step } = event;
      const { target, text } = describeStep(event, latest.current.t);
      const make = (key: string): CursorStep => {
        count += 1;
        return { id: count, ref: step.ref, key, value: null, previous: null, target, text, element: null, button: event.button };
      };

      if (phase === "asked") {
        const isOnIt = settleAsked();
        // Asked twice about one step, as for a marked button in a closed menu: stay.
        if (isOnIt && asked?.ref === step.ref && asked.text === text) {
          clearTimeout(timer);
          return;
        }
        if (isOnIt) show(null);
        const waiting = { ...make("asked"), waiting: true };
        asked = waiting;
        // An answer that comes at once needs no pointing at the question.
        const isQuiet = REPORTED_ACTION.test(step.action) && step.confirm === undefined;
        askTimer = setTimeout(() => add(waiting), isQuiet ? LONG_WAIT_MS : SETTLE_MS);
        return;
      }

      const isOnIt = settleAsked();
      if (phase === "refused") {
        asked = null;
        if (!isOnIt) return;
        clearTimeout(timer);
        show(null);
        return;
      }
      if (isOnIt) {
        // The wait was its time on screen: what happened takes its place at once.
        shownAt = Number.NEGATIVE_INFINITY;
        rest();
      }
      if (phase === "pressed") {
        asked = null;
        add(make("press"));
      } else if (step.action !== "press") {
        asked = null;
        if (!REPORTED_ACTION.test(step.action)) add(make("step"));
      }
    };

    const stop = agent.subscribe((change) => {
      if (change.source !== "agent" || change.component === "agent-cursor") return;
      const target = change.label ?? change.component.replaceAll("-", " ");
      const custom = latest.current.describe?.(change);
      if (custom === null) return;
      count += 1;
      add({
        id: count,
        ref: change.ref,
        key: change.key,
        value: change.value,
        previous: change.previous,
        target,
        text: custom ?? describeChange(change, target, agent, latest.current.t),
        element: null,
      });
    });
    const stopSteps = steps?.subscribe(onStep);
    return () => {
      stop();
      stopSteps?.();
      clearTimeout(timer);
      clearTimeout(askTimer);
      setStep(null);
    };
  }, [agent, steps]);

  return step;
}

/** Calls `onRect` with the element's box now and each time it moves, until it changes. */
function useElementRect(element: HTMLElement, onRect: (rect: DOMRect, moved: boolean) => void) {
  const callback = useRef(onRect);
  useLayoutEffect(() => {
    callback.current = onRect;
  });
  useLayoutEffect(() => {
    let last: DOMRect | undefined;
    // One box read a frame, only while the cursor shows, covers scrolling,
    // resizing and content that moves the control without either.
    const read = () => {
      if (!element.isConnected) return;
      const rect = element.getBoundingClientRect();
      if (
        last &&
        last.left === rect.left &&
        last.top === rect.top &&
        last.width === rect.width &&
        last.height === rect.height
      ) {
        return;
      }
      callback.current(rect, last !== undefined);
      last = rect;
    };
    read();
    // After Motion's values have moved and before it draws, so the cursor keeps up
    // with a control that Motion moves.
    frame.preRender(read, true);
    return () => cancelFrame(read);
  }, [element]);
}

/**
 * What the arrow points at: a slider's only handle, so it rides along as the
 * value moves, or else the control itself. The ring stays around the control.
 */
function pointElement(element: HTMLElement) {
  if (!element.matches('[data-slot="slider"]')) return element;
  const handles = element.querySelectorAll<HTMLElement>('[data-slot="slider-thumb"]');
  return handles.length === 1 && handles[0].checkVisibility?.() !== false ? handles[0] : element;
}

/** Where the tip lands: inside the control, low and right so the arrow hides little of it. */
function tipIn(rect: DOMRect) {
  const x = rect.left + Math.min(rect.width * 0.62, Math.max(rect.width - 18, rect.width / 2));
  const y = rect.top + rect.height * 0.62;
  return {
    x: Math.min(Math.max(x, 12), Math.max(window.innerWidth - 24, 12)),
    y: Math.min(Math.max(y, 12), Math.max(window.innerHeight - 24, 12)),
  };
}

/** Soft outline that settles around the control the cursor points at. */
function TargetRing({ element, reduced }: { element: HTMLElement; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useElementRect(element, (rect) => {
    const ring = ref.current;
    if (!ring) return;
    const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
    ring.style.transform = `translate(${rect.left - RING_GAP}px, ${rect.top - RING_GAP}px)`;
    ring.style.width = `${rect.width + RING_GAP * 2}px`;
    ring.style.height = `${rect.height + RING_GAP * 2}px`;
    ring.style.borderRadius = `${Math.max(radius, 8) + RING_GAP}px`;
  });
  return (
    <span ref={ref} data-agent-cursor-ring="" className="absolute top-0 left-0 block">
      <motion.span
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.06 }}
        // The outline lands with the arrow, not before it.
        animate={{ opacity: 1, scale: 1, transition: { ...(reduced ? { duration: 0.16, ease: EASE_OUT } : SPRING_LAYOUT), delay: reduced ? 0 : 0.16 } }}
        exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }}
        className="absolute inset-0 rounded-[inherit] border-[1.5px] border-fader-accent/60 ring-4 ring-fader-accent/12"
      />
    </span>
  );
}

/** Lets what is left of the way run out from `distance`, at the speed the cursor already has. */
function travel(way: MotionValue<number>, distance: number) {
  const velocity = way.getVelocity();
  way.jump(distance);
  animate(way, 0, { ...SPRING_LAYOUT, velocity });
}

/** The arrow and its tag, gliding from control to control. */
function Marker({ step, element, reduced }: { step: CursorStep; element: HTMLElement; reduced: boolean }) {
  // Where the tip belongs, and how much of the way there is left. Kept apart, so a
  // control that moves or scrolls carries the cursor along, also one still arriving.
  const tipX = useMotionValue(0);
  const tipY = useMotionValue(0);
  const wayX = useMotionValue(0);
  const wayY = useMotionValue(0);
  const x = useTransform(() => tipX.get() + wayX.get());
  const y = useTransform(() => tipY.get() + wayY.get());
  const placed = useRef(false);
  const [side, setSide] = useState({ left: false, above: false });

  // Strict Mode mounts twice, and the second mount has to start afresh too.
  useLayoutEffect(
    () => () => {
      placed.current = false;
    },
    [],
  );
  useElementRect(pointElement(element), (rect, moved) => {
    const tip = tipIn(rect);
    const left = tip.x + TAG_ROOM.x > window.innerWidth && tip.x > window.innerWidth / 2;
    const above = tip.y + TAG_ROOM.y > window.innerHeight;
    setSide((now) => (now.left === left && now.above === above ? now : { left, above }));

    const from = { x: tipX.get() + wayX.get(), y: tipY.get() + wayY.get() };
    tipX.jump(tip.x);
    tipY.jump(tip.y);
    if (reduced || moved) return;
    // The first control is entered from close by, every later one from the one before.
    let way = { x: from.x - tip.x, y: from.y - tip.y };
    if (!placed.current) way = { x: left ? -ENTER_OFFSET : ENTER_OFFSET, y: above ? -ENTER_OFFSET : ENTER_OFFSET };
    placed.current = true;
    travel(wayX, way.x);
    travel(wayY, way.y);
  });

  return (
    <motion.span
      data-agent-cursor-marker=""
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.16, ease: EASE_OUT } }}
      exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }}
      style={{ x, y }}
      className="absolute top-0 left-0 block size-0"
    >
      {reduced || step.waiting ? null : (
        // One ripple from the tip as it lands, the cursor's press. A step that
        // still waits has not happened, so it gets none.
        <motion.span
          key={`ripple-${step.id}`}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.5, 0], scale: [0.5, 1, 1.7] }}
          transition={{ duration: 0.5, delay: 0.24, ease: EASE_OUT }}
          className="absolute -top-4 -left-4 size-8 rounded-full border-[1.5px] border-fader-accent"
        />
      )}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="absolute -top-1 -left-1 size-7 overflow-visible fill-fader-accent stroke-background drop-shadow-md"
        strokeWidth={1.75}
        strokeLinejoin="round"
      >
        <path d="M3.4 3.4 20.2 9.7 12.6 12.6 9.7 20.2Z" />
      </svg>
      <span
        className={cn(
          "absolute flex",
          side.left ? "right-3 justify-end" : "left-5.5",
          side.above ? "bottom-4 items-end" : "top-5.5 items-start",
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={step.text}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)", transition: { ...SPRING_LAYOUT, delay: 0.06 } }}
            exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_OUT } }}
            className="block h-7 w-max max-w-64 truncate rounded-full bg-fader-accent px-3 text-xs leading-7 font-medium text-fader-accent-foreground shadow-lg ring-1 ring-background/40"
          >
            {step.text}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
}

export type AgentCursorProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** The app's bridge, the object `createAgent()` returns. Pass null until it exists. */
  agent: AgentCursorBridge | null | undefined;
  /** The callback from `allowWithCursor(rule)`, the same one the bridge got in `createAgent({ allow })`. It wraps the `allow` rule you have, or none, and never changes the answer. Adds presses, and points at a step while it waits for an answer. */
  steps?: AgentCursorAllow | null;
  /** Quiet time after the last action before the cursor fades out, in milliseconds. Default: 1800 */
  hideAfter?: number;
  /** Scroll the changed control into view before pointing at it. Default: false */
  scrollIntoView?: boolean;
  /** Words for one change: return text to replace the default, null to skip the change, or undefined to keep the default. */
  describe?: (change: ObservedChange) => string | null | undefined;
  /** Localized text overrides for the tag and the announcement. */
  labels?: Partial<typeof agentCursorMessages>;
};

/**
 * On-page cursor that follows what an agent does through the UI SDK bridge:
 * it glides to each control the agent changes, rings it, says what happened,
 * and fades out when the agent goes quiet. With `steps` it also follows presses
 * and waits at a control until a person has answered. Never takes the pointer or focus.
 */
export function AgentCursor({
  agent,
  steps,
  hideAfter = 1800,
  scrollIntoView = false,
  describe,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: AgentCursorProps) {
  const t = useMessages("agent-cursor", agentCursorMessages, labels);
  const { reduced } = useMotionPresets();
  const step = useAgentSteps(agent, steps, hideAfter, describe, t);
  const element = step?.element ?? null;

  useEffect(() => {
    if (scrollIntoView && element) {
      element.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    }
  }, [element, reduced, scrollIntoView]);

  return (
    <AgentCursorRoot
      {...props}
      active={step !== null}
      target={step?.target ?? null}
      activity={step?.text ?? null}
      aria-label={ariaLabel ?? t("regionLabel")}
      className={cn(
        // An empty box at the corner of the screen: the visuals hang off it, so
        // nothing of the overlay can catch a press or add a scroll area.
        "pointer-events-none fixed inset-auto top-0 left-0 z-50 m-0 block size-0 select-none overflow-visible border-0 bg-transparent p-0 text-foreground",
        className,
      )}
    >
      <span className="sr-only">{step?.text}</span>
      <span aria-hidden="true">
        <AnimatePresence>
          {step && element ? <TargetRing key={`ring-${step.ref}`} element={element} reduced={reduced} /> : null}
        </AnimatePresence>
        <AnimatePresence>
          {step && element ? (
            // Reduced motion gets a new marker at each control, so it fades in
            // place there and never travels.
            <Marker key={reduced ? `marker-${step.ref}` : "marker"} step={step} element={element} reduced={reduced} />
          ) : null}
        </AnimatePresence>
      </span>
    </AgentCursorRoot>
  );
}
