"use client";

import { createAgent } from "@ui-sdk/react/agent";
import { createHistory } from "@ui-sdk/react/history";
import { elementOf, withSource } from "@ui-sdk/react/observe";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { allowWithCursor } from "@/components/ui/agent-cursor";
import { getMotionSpeed } from "@/lib/motion-speed";

/** What every piece on the desk wears. */
export type Look = {
  /** The accent color, as a hex. */
  accent: string;
  /** How round a card is, px. */
  corners: number;
  /** How far the pieces stand off the desk, from 0 to 100. */
  depth: number;
};
export type LookPart = keyof Look;
/** Who caused a change, as UI SDK reports it: "agent", or how a person did it. Without one it is the person. */
type Source = Parameters<typeof withSource>[0];

/** The ink of the page with a trace of orange in it, so the picker's hue is there before its color is. */
export const INK = "#0b0a09";
const START: Look = { accent: INK, corners: 11, depth: 10 };
/** The brand the AI is asked for. */
const BRAND: Look = { accent: "#ff5b1f", corners: 24, depth: 80 };
/** In the order the AI goes. */
const PARTS = ["accent", "corners", "depth"] as const satisfies LookPart[];

// The AI is paced so that a person can follow it.
/** Reading time before a change. AgentCursor points at a step once it has waited this long. */
const LOOK_MS = 1000;
/** The same for a control nobody can see: too short to bring the cursor. */
const LOOK_UNSEEN_MS = 800;
/** The cursor's way to the control. */
const REACH_MS = 460;
/** The page's way to a control below the bar. */
const SCROLL_MS = 450;
/** The desk is laid out and has been seen before the AI starts by itself. */
const START_MS = 1300;
/** How long the bar says "Undone" before it offers the next turn. */
const UNDONE_MS = 4200;

/** Waits at the pace of the site's Speed fader, and no longer once the turn is stopped. */
function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms / getMotionSpeed());
    signal.addEventListener("abort", done);
  });
}

/** Whether the spot the cursor points at can be seen: on the screen, and not under the bar. */
export function inSight(control: Element | undefined) {
  if (!control) return false;
  const { left, top, width, height } = control.getBoundingClientRect();
  return control.contains(document.elementFromPoint(left + width * 0.62, top + height * 0.62));
}

/** Whether the element still has a good part of the screen, so the person has not scrolled on. */
function isWatched(element: Element | null) {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  return top < window.innerHeight && bottom > window.innerHeight / 3;
}

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Set while an undo runs. It sets the values through the same bridge, and it is the person's own press, so nothing waits. */
let isRestoring = false;
/** Hears that the AI has read a control and goes for it. */
let onReach: (() => void) | null = null;
/** The AI shows itself once per visit, and only to someone who has not taken the controls first. */
let isShown = false;

export const heroAllow = allowWithCursor(async (step, { signal }) => {
  if (isRestoring) return true;
  const isSeen = inSight(elementOf(step.ref));
  // The cursor counts in real time, whatever the Speed fader says.
  await pause(isSeen ? LOOK_MS : LOOK_UNSEEN_MS * getMotionSpeed(), signal);
  onReach?.();
  if (isSeen) await pause(REACH_MS, signal);
  return !signal.aborted;
});

type Agent = ReturnType<typeof createAgent>;
let bridge: Agent | null = null;
/** One bridge for the page, made in the browser. A bridge can't be taken down, so it is kept. */
function getAgent() {
  bridge ??= createAgent({ allow: heroAllow });
  return bridge;
}

/**
 * The look of the desk, and the AI that changes it. The steps are written here,
 * not by a model. Everything after that is what an app gets: the bridge sets the
 * components, and undo takes back what the agent changed and leaves what the
 * person did.
 */
export function useHeroAgent(labels: Record<LookPart, string>) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const panel = useRef<HTMLElement>(null);
  /** The first control the AI goes to. It waits until this one is in view. */
  const first = useRef<HTMLDivElement>(null);
  const history = useRef<ReturnType<typeof createHistory> | null>(null);
  const turn = useRef<AbortController | null>(null);

  // `travels`: the AI or one press changed it, so it goes from the control across the desk. A drag is followed at once.
  const [{ travels, ...look }, setLook] = useState({ ...START, travels: false });
  const [phase, setPhase] = useState<"ready" | "working" | "undone">("ready");
  /** Whether a person asked for this turn, and did not just watch it start. */
  const [asked, setAsked] = useState(false);
  /** The part of the look the AI is at. Null while it reads the page. */
  const [step, setStep] = useState<LookPart | null>(null);
  /** What each part was before the agent changed it. A person's change settles it. */
  const [before, setBefore] = useState<Partial<Look>>({});
  /** Whether the person changed something since the last turn began, up to its undo. */
  const [kept, setKept] = useState(false);

  useEffect(() => {
    const live = getAgent();
    const recorder = createHistory(live, { within: () => panel.current });
    setAgent(live);
    history.current = recorder;
    const desk = panel.current;
    // A person is at the desk before the AI is, so it won't start by itself.
    const takeOver = () => {
      isShown = true;
    };
    desk?.addEventListener("focusin", takeOver);
    // They may have been faster than this code.
    if (desk?.contains(document.activeElement)) takeOver();
    return () => {
      desk?.removeEventListener("focusin", takeOver);
      onReach = null;
      turn.current?.abort();
      recorder.destroy();
    };
  }, []);

  useEffect(() => {
    if (phase !== "undone") return;
    const timer = setTimeout(() => setPhase("ready"), UNDONE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const set = <Part extends LookPart>(part: Part, value: Look[Part], travels: boolean) =>
    setLook((now) => ({ ...now, [part]: value, travels }));
  const settle = (part: LookPart) => setBefore(({ [part]: _settled, ...rest }) => rest);

  /** `isPress`: one press set it, not a hand that is still moving. */
  const change = <Part extends LookPart>(part: Part, value: Look[Part], source?: Source, isPress = false) => {
    const was = look[part];
    if (value === was) return;
    const byAI = source === "agent" && !isRestoring;
    if (byAI) setBefore((now) => (part in now ? now : { ...now, [part]: was }));
    else settle(part);
    if (!byAI && !isRestoring) {
      isShown = true;
      if (phase !== "undone") setKept(true);
    }
    set(part, value, source === "agent" || isRestoring || isPress);
  };

  /** Takes back one thing the AI changed. */
  const putBack = (part: LookPart) => {
    const was = before[part];
    if (was === undefined) return;
    settle(part);
    set(part, was, true);
  };

  const run = async (byPerson: boolean) => {
    const live = getAgent();
    const controller = new AbortController();
    const { signal } = controller;
    turn.current = controller;
    isShown = true;
    // What the last turn left is settled by now, so undo only ever reaches this one.
    history.current?.clear();
    setAsked(byPerson);
    setStep(null);
    setKept(false);
    setPhase("working");

    const controls = live.snapshot();
    for (const part of PARTS) {
      const ref = controls.find(
        ({ label, actions, ref }) =>
          label === labels[part] && actions?.includes("setValue") && panel.current?.contains(elementOf(ref) ?? null),
      )?.ref;
      if (!ref) continue;
      onReach = () => setStep(part);
      // The page moves only for someone who asked, and is still here.
      const control = elementOf(ref);
      if (byPerson && !inSight(control) && isWatched(panel.current)) {
        control?.scrollIntoView({ block: "center", behavior: prefersStill() ? "instant" : "smooth" });
        await pause(SCROLL_MS, signal);
      }
      if (signal.aborted) break;
      const result = await live.act({ steps: [{ ref, action: "setValue", args: [BRAND[part]] }] }, { signal });
      if (!result.ok) break;
    }
    setPhase("ready");
  };

  const begin = useEffectEvent(() => {
    if (isShown || phase !== "ready" || prefersStill() || document.visibilityState !== "visible") return;
    void run(false);
  });
  useEffect(() => {
    if (!first.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        clearTimeout(timer);
        if (entries.at(-1)?.isIntersecting) timer = setTimeout(() => begin(), START_MS);
      },
      { threshold: 0.6 },
    );
    observer.observe(first.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const undo = async (source: Source) => {
    // First, so the bar never offers the next turn while this one is being taken back.
    setPhase("undone");
    isRestoring = true;
    try {
      await withSource(source, () => history.current?.undoSource("agent"));
    } finally {
      isRestoring = false;
    }
  };

  return {
    agent,
    panel,
    first,
    look,
    travels,
    change,
    putBack,
    before,
    kept,
    phase,
    asked,
    step,
    run: () => run(true),
    stop: () => turn.current?.abort(),
    undo,
  };
}

export type HeroAgent = ReturnType<typeof useHeroAgent>;
