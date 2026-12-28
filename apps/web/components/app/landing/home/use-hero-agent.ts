"use client";

import { type AgentAction, createAgent } from "@ui-sdk/react/agent";
import { createHistory } from "@ui-sdk/react/history";
import { elementOf, withSource } from "@ui-sdk/react/observe";
import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { createAgentConfirm } from "@/components/ui/agent-confirm";
import { allowWithCursor } from "@/components/ui/agent-cursor";
import { getMotionSpeed } from "@/lib/motion-speed";

/** False on the server and while its page is taken over, true from then on. */
const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

export type HeroTheme = "light" | "dark";
export type HeroFont = "geist" | "mono" | "serif";

/** What the rows set. `theme` is the site's own choice, so it can be "system" too. */
type Settings = { weight: number; theme: string; font: HeroFont; sound: boolean };
/** Who caused a change, as UI SDK reports it: "agent", or how a person did it. Without one it is the person. */
type Source = Parameters<typeof withSource>[0];

export const WEIGHT_MIN = 100;
export const WEIGHT_MAX = 900;
const WEIGHT_START = 600;
const WEIGHT_LIGHT = 300;

// The AI is paced so that a person can follow it.
/** Reading time before a change. AgentCursor points at a step once it has waited this long. */
const LOOK_MS = 1000;
/** The cursor's way to the control. */
const REACH_MS = 420;
/** What just changed settles before the AI asks for something. */
const SETTLE_MS = 900;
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

export const heroConfirm = createAgentConfirm();
const isAsking = () => heroConfirm.requests().length > 0;

/**
 * Set while an undo runs: whether a value may go back. Undo sets the values
 * through the same bridge, and it is the person's own press, so nothing waits.
 */
let restoring: ((step: AgentAction) => boolean) | null = null;
/** Hears each step as the cursor sets off for it. */
let onStep: ((step: AgentAction) => void) | null = null;

export const heroAllow = allowWithCursor(async (step, context) => {
  if (restoring) return restoring(step);
  if (step.action !== "press") await pause(LOOK_MS, context.signal);
  onStep?.(step);
  await pause(REACH_MS, context.signal);
  return context.signal.aborted ? false : heroConfirm.allow(step, context);
});

type Agent = ReturnType<typeof createAgent>;
let bridge: Agent | null = null;
/** One bridge for the page, made in the browser. A bridge can't be taken down, so it is kept. */
function getAgent() {
  bridge ??= createAgent({ allow: heroAllow });
  return bridge;
}

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Whether the element still has a good part of the screen, so the person has not scrolled on. */
function isWatched(element: Element | null) {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  return top < window.innerHeight && bottom > window.innerHeight / 3;
}

/** On a small screen the control the AI goes to can be out of sight, or under the bar. */
function reveal(element: Element | undefined) {
  element?.scrollIntoView({ block: "nearest", behavior: prefersStill() ? "instant" : "smooth" });
}

/** The CSS properties a theme change recolours. */
const COLORS = /color|shadow|fill|stroke/;
let fading: ViewTransition | null = null;

/** Crosses the whole page over to its new colours, or changes it at once where that cannot or should not move. */
function fadePage(apply: () => void) {
  if (typeof document.startViewTransition !== "function" || prefersStill()) {
    apply();
    return;
  }
  const root = document.documentElement;
  root.setAttribute("data-page-fade", "");
  const transition = document.startViewTransition(() => {
    // The new page shows as soon as this returns, so React has to be done by then,
    // and what fades between colours by itself has to be in the new ones already.
    flushSync(apply);
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition && COLORS.test(animation.transitionProperty)) animation.finish();
    }
  });
  fading = transition;
  const clear = () => {
    if (fading !== transition) return;
    fading = null;
    root.removeAttribute("data-page-fade");
  };
  // Rejects when the browser skips the picture, as in a hidden tab. The theme is applied all the same.
  transition.ready.catch(() => {});
  transition.finished.then(clear, clear);
}

/**
 * The first screen's settings, and the AI that changes them. The steps are
 * written here, not by a model. Everything after that is what an app gets: the
 * bridge sets the components, a marked button asks first, and undo takes back
 * what the agent changed and leaves what the person did.
 */
export function useHeroAgent(labels: { weight: string; theme: string; star: string }) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const history = useRef<ReturnType<typeof createHistory> | null>(null);
  const turn = useRef<AbortController | null>(null);

  // `glides`: the AI or an undo moved it, so it travels where a drag follows the hand.
  const [weight, setWeight] = useState({ value: WEIGHT_START, glides: false });
  const [font, setFont] = useState<HeroFont>("geist");
  const { enabled: sound, known: soundKnown, setEnabled: setSound } = useSiteSound();
  const { theme: chosen, resolvedTheme, setTheme } = useTheme();
  /** The theme as this screen left or found it. Another one was picked elsewhere: with Shift+D, or in another tab. */
  const seen = useRef(chosen);
  // The server can't know the theme, so nothing is picked until the page is live.
  const hydrated = useHydrated();
  const theme: HeroTheme | null = hydrated ? (resolvedTheme === "dark" ? "dark" : "light") : null;

  const [phase, setPhase] = useState<"ready" | "working" | "undone">("ready");
  /** The step under way. Null while the AI reads the page. */
  const [step, setStep] = useState<AgentAction | null>(null);
  /** What each setting was before the agent changed it. A person's change settles it. */
  const [before, setBefore] = useState<Partial<Settings>>({});
  /** What the person changed since the last turn began, up to its undo. */
  const [mine, setMine] = useState<(keyof Settings)[]>([]);
  const asking = useSyncExternalStore(heroConfirm.subscribe, isAsking, () => false);

  useEffect(() => {
    const live = getAgent();
    const recorder = createHistory(live, { within: () => panel.current });
    setAgent(live);
    history.current = recorder;
    onStep = (next) => {
      setStep(next);
      if (isWatched(panel.current)) reveal(elementOf(next.ref));
    };
    return () => {
      onStep = null;
      turn.current?.abort();
      recorder.destroy();
    };
  }, []);

  useEffect(() => {
    if (phase !== "undone") return;
    const timer = setTimeout(() => setPhase("ready"), UNDONE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const note = (key: keyof Settings, was: unknown, source?: Source) => {
    if (source === "agent" && !restoring) {
      setBefore((now) => (key in now ? now : { ...now, [key]: was }));
      return;
    }
    setBefore(({ [key]: _settled, ...rest }) => rest);
    if (!restoring && phase !== "undone") setMine((now) => (now.includes(key) ? now : [...now, key]));
  };

  // The bridge only hears the components, so a theme picked elsewhere is noted here, as the person's.
  const noteTheme = useEffectEvent((now: string | undefined) => {
    if (now === seen.current) return;
    seen.current = now;
    note("theme", now);
  });
  useEffect(() => noteTheme(chosen), [chosen]);

  const changeWeight = (value: number, source?: Source) => {
    if (value === weight.value) return;
    note("weight", weight.value, source);
    setWeight({ value, glides: source === "agent" || restoring !== null || value === before.weight });
  };
  const changeTheme = (next: HeroTheme | null, source?: Source) => {
    if (!next || next === theme) return;
    // Undo gives back the choice, which can be to follow the system, and not just the colours.
    const choice = restoring ? (before.theme ?? next) : next;
    note("theme", chosen ?? "system", source);
    fadePage(() => {
      seen.current = choice;
      setTheme(choice);
    });
  };
  const changeFont = (next: HeroFont | null, source?: Source) => {
    if (!next || next === font) return;
    note("font", font, source);
    setFont(next);
  };
  const changeSound = (next: boolean, source?: Source) => {
    note("sound", sound, source);
    setSound(next);
  };

  const run = async () => {
    const live = getAgent();
    const controller = new AbortController();
    const { signal } = controller;
    turn.current = controller;
    // What the last turn left is settled by now, so undo only ever reaches this one.
    history.current?.clear();
    setStep(null);
    setMine([]);
    setPhase("working");

    const parts = live.snapshot();
    const refOf = (label: string) =>
      parts.find((part) => part.label === label && panel.current?.contains(elementOf(part.ref) ?? null))?.ref;
    const plan = [
      { ref: refOf(labels.weight), action: "setValue", args: [weight.value > WEIGHT_LIGHT ? WEIGHT_LIGHT : WEIGHT_MIN] },
      { ref: refOf(labels.theme), action: "setValue", args: [theme === "dark" ? "light" : "dark"] },
      { ref: refOf(labels.star), action: "press" },
    ];
    for (const { ref, ...rest } of plan) {
      if (!ref) continue;
      if (rest.action === "press") await pause(SETTLE_MS, signal);
      if (signal.aborted) break;
      const result = await live.act({ steps: [{ ref, ...rest }] }, { signal });
      if (!result.ok) break;
    }
    setPhase("ready");
  };

  const undo = async (source: Source) => {
    // First, so the bar never offers the next turn while this one is being taken back.
    setPhase("undone");
    // A theme the person has picked elsewhere since stays. The history could not hear of it.
    restoring = (step) => step.label !== labels.theme || before.theme !== undefined;
    try {
      await withSource(source, () => history.current?.undoSource("agent"));
    } finally {
      restoring = null;
    }
  };

  return {
    agent,
    panel,
    weight,
    theme,
    font,
    sound,
    soundKnown,
    changeWeight,
    changeTheme,
    changeFont,
    changeSound,
    before,
    mine,
    phase,
    step,
    asking,
    run,
    stop: () => turn.current?.abort(),
    undo,
  };
}

export type HeroAgent = ReturnType<typeof useHeroAgent>;
