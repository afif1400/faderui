"use client";

import { type ChangeDetails, createChange, createController, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ArrowRight, Undo2 } from "lucide-react";
import {
  animate,
  motion,
  type PanInfo,
  useMotionValue,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EASE_OUT, SPRING_LAYOUT, SPRING_PANEL } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { popInSound } from "@/lib/sounds/pop-in";
import { whooshSound } from "@/lib/sounds/whoosh";
import { cn } from "@/lib/utils";

/** Default English labels for CardStack. */
export const cardStackMessages = {
  roleDescription: "card stack",
  next: "Next card",
  back: "Back",
  undo: "Undo",
  position: "{card}, {position} of {total}",
  decided: "{choice}: {card}.",
  wentBack: "Back to {card}.",
  endTitle: "No cards left",
  endAnnouncement: "No cards left.",
  hintPlain: "Swipe a card away or press Right Arrow for the next one. Left Arrow or Backspace goes back.",
  hintChoices: "Swipe left or press Left Arrow for {left}; swipe right or press Right Arrow for {right}. Backspace undoes.",
};

/** One card in the stack. */
export type CardStackItem = {
  /** Stable unique id. */
  id: string;
  /** Short name of the card, read by screen readers and agents. */
  label: string;
  /** What the card shows. */
  content: ReactNode;
};

/** Which way a card left: the left or the right meaning. */
export type CardStackChoice = "left" | "right";

/** What a swipe each way means, such as Skip and Keep. */
export type CardStackChoices = {
  /** Meaning of a swipe to the left, such as "Skip". */
  left: string;
  /** Meaning of a swipe to the right, such as "Keep". */
  right: string;
};

/** Why the stack moved: a choice, plain next, or back. */
export type CardStackReason = "choose-left" | "choose-right" | "next" | "back";

type Move = "left" | "right" | "next" | "back";

type CardStackPrimitiveOptions = {
  index?: number;
  cards?: readonly string[];
  choices?: CardStackChoices | null;
  decisions?: readonly { card: string; choice: string }[];
  controller?: unknown;
  onIndexChange?: (index: number, details: ChangeDetails<CardStackReason>) => void;
};

const read = (options: CardStackPrimitiveOptions) => {
  const cards = options.cards ?? [];
  const index = Math.min(cards.length, Math.max(0, options.index ?? 0));
  return {
    index,
    total: cards.length,
    current: cards[index] ?? null,
    choices: options.choices ? [options.choices.left, options.choices.right] : [],
    decisions: options.decisions ?? [],
  };
};

type CardStackApi = {
  move: (move: Move, event?: Event) => boolean;
};

const cardStackPrimitive = definePrimitive({
  name: "card-stack",
  options: {
    index: "number",
    cards: "value",
    choices: "value",
    decisions: "value",
    controller: "value",
    onIndexChange: "callback",
  },
  // The app (or the component for it) always holds the index, so every value
  // here is read from the options and the agent sees what is on screen.
  controlled: ["index", "total", "current", "choices", "decisions"],
  state: (options: CardStackPrimitiveOptions) => ({ ...read(options), pending: false }),
  sync: read,
  api: (context) => {
    const change = createChange(context);
    const waits = new Set<() => void>();
    context.onDestroy(() => {
      for (const stop of waits) stop();
    });

    // The one path every move takes: a swipe, a button, a key or an agent.
    const move = (kind: Move, event?: Event) => {
      const { index, total, choices } = read(context.options());
      if (kind === "back") {
        if (index === 0) throw new Error("Card stack is already at its first card.");
        return change("index", index - 1, { reason: "back", event });
      }
      if (index >= total) throw new Error("Card stack has no cards left.");
      if (kind === "next" && choices.length) {
        throw new Error(`Card stack asks for a choice: decide "${choices[0]}" or "${choices[1]}".`);
      }
      if (kind !== "next" && !choices.length) {
        throw new Error("Card stack has no choices; use next.");
      }
      const reason: CardStackReason = kind === "next" ? "next" : kind === "left" ? "choose-left" : "choose-right";
      return change("index", index + 1, { reason, event });
    };

    // An agent's move is done only once the index really changed; an app that
    // holds the index and keeps it gets a failed step, not a false yes.
    const settle = (kind: Move) => {
      const before = context.store.get().index;
      const target = kind === "back" ? before - 1 : before + 1;
      if (!move(kind)) throw new Error("The app refused the move; the stack did not change.");
      if (context.store.get().index === target) return Promise.resolve();
      context.store.set({ pending: true });
      return new Promise<void>((resolve, reject) => {
        const stop = () => {
          unsubscribe();
          clearTimeout(timer);
          waits.delete(stop);
          context.store.set({ pending: false });
        };
        const unsubscribe = context.store.subscribe(() => {
          if (context.store.get().index !== target) return;
          stop();
          resolve();
        });
        const timer = setTimeout(() => {
          stop();
          reject(new Error(`The app kept the stack at card ${before + 1}; it did not move.`));
        }, 800);
        waits.add(stop);
      });
    };

    const api: CardStackApi & {
      next: () => Promise<void>;
      back: () => Promise<void>;
      decide: (choice: string) => Promise<void>;
    } = {
      move,
      /** Goes on to the next card, in a stack without choices. */
      next: () => settle("next"),
      /** Goes back one card and takes back the choice made on it. */
      back: () => settle("back"),
      /** Sends the top card away with a choice: its label, such as "Keep", or "left" or "right". */
      decide: (choice: string) => {
        const { choices } = read(context.options());
        if (!choices.length) throw new Error("Card stack has no choices; use next.");
        const wanted = String(choice).trim().toLowerCase();
        const side =
          wanted === "left" || wanted === choices[0]?.toLowerCase()
            ? "left"
            : wanted === "right" || wanted === choices[1]?.toLowerCase()
              ? "right"
              : null;
        if (!side) throw new Error(`Card stack's choices are "${choices[0]}" and "${choices[1]}", not "${choice}".`);
        return settle(side);
      },
    };
    const controller = context.options().controller as { attach?: (api: CardStackApi) => () => void } | undefined;
    if (controller?.attach) context.onDestroy(controller.attach(api));
    return api;
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: (state) => ({
        "data-index": String(state.index),
        "data-ended": state.index >= state.total ? "" : undefined,
      }),
    }),
  }),
  agent: { actions: ["next", "back", "decide"] },
});

const { Root: CardStackRoot } = createParts(cardStackPrimitive, { root: "div" });

function createCardStackController() {
  return createController<CardStackApi>();
}

export type CardStackProps = Omit<ComponentProps<"div">, "children" | "defaultValue"> & {
  /** The cards, top first. */
  cards: readonly CardStackItem[];
  /** Name of the stack for screen readers and agents. Pass `aria-label` instead when it is named elsewhere. */
  label?: string;
  /** Controlled position: the index of the top card. `cards.length` is the end. */
  index?: number;
  /** Starting position when uncontrolled. Default: 0 */
  defaultIndex?: number;
  /** Runs when the stack wants to move; `details.cancel()` stops it and the card springs back. `details.reason` says how: "choose-left", "choose-right", "next" or "back". */
  onIndexChange?: (index: number, details: ChangeDetails<CardStackReason>) => void;
  /** What a swipe each way means. Without them, a swipe either way goes on to the next card. */
  choices?: CardStackChoices;
  /** Runs once a card has really left with a choice. */
  onDecide?: (card: CardStackItem, choice: CardStackChoice) => void;
  /** How many cards show in the pile, the top one included. Default: 3 */
  visible?: number;
  /** Shown in place of the cards once every card is gone. Default: a summary of the choices */
  endState?: ReactNode;
  /** Play a soft whoosh when a person sends a card away and a pop when one comes back. Default: false */
  sound?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof cardStackMessages>;
};

/** How far the pile steps back for each card under the top one. */
const DEPTH_Y = 12;
const DEPTH_SCALE = 0.05;
/** Past this share of the card's width, or this speed in px/s, a drag is a throw. */
const THROW_SHARE = 0.32;
const THROW_SPEED = 650;
/** Speed of a throw by key, button or agent, px/s. */
const KEY_SPEED = 1500;
/** A slow push still leaves at least this fast, px/s. */
const MIN_SPEED = 900;

/** How the last move was meant: which way the card goes, how fast, and whose move it was. */
type Intent = { move: Move; side: CardStackChoice; velocity: number; person: boolean; at: number };

/**
 * A pile of cards to go through one at a time: swipe the top card away, use
 * the buttons or the arrow keys, give each swipe a meaning such as Keep or
 * Skip, take the last one back, and reach an end. A thrown card leaves at the
 * speed it was let go.
 */
export function CardStack({
  cards,
  label,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  choices,
  onDecide,
  visible = 3,
  endState,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  ...props
}: CardStackProps) {
  const t = useMessages("card-stack", cardStackMessages, labels);
  const { reduced } = useMotionPresets();
  const hintId = useId();
  const [controller] = useState(createCardStackController);
  const [own, setOwn] = useState(defaultIndex);
  const index = Math.min(cards.length, Math.max(0, indexProp ?? own));
  const [decisions, setDecisions] = useState<Record<string, CardStackChoice>>({});
  const [announcement, setAnnouncement] = useState("");
  // A person's throw speed and direction, waiting for the change it asked for.
  const pendingRef = useRef<{ velocity: number; side: CardStackChoice } | null>(null);
  // The move that is happening, read by the cards as they leave or come back.
  const intentRef = useRef<Intent | null>(null);
  const lastIndex = useRef(index);
  const playWhoosh = useSound(whooshSound, { enabled: sound });
  const playPop = useSound(popInSound, { enabled: sound });
  const stackRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  // Whether focus sits on one of the buttons, so it can be kept when that button goes away.
  const controlsFocused = useRef(false);
  const depth = Math.max(1, Math.floor(visible));

  // Only a move that really happened records a choice, speaks, or plays a sound.
  useLayoutEffect(() => {
    const before = lastIndex.current;
    if (before === index) return;
    lastIndex.current = index;
    // Undo leaves at the first card and the choices leave at the end; focus moves to a button that is still there.
    const active = document.activeElement;
    if (controlsFocused.current && (!active || active === document.body)) {
      controlsRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    }
    const intent = intentRef.current && performance.now() - intentRef.current.at < 1500 ? intentRef.current : null;
    // Cards that are back in the pile are undecided again, one undone or all of them.
    if (index < before) {
      const ahead = new Set(cards.slice(index).map((card) => card.id));
      setDecisions((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !ahead.has(id))));
    }
    const top = cards[index];
    const where = top ? t("position", { card: top.label, position: index + 1, total: cards.length }) : t("endAnnouncement");
    if (index === before + 1) {
      const gone = cards[before];
      const choice = intent?.move === "left" || intent?.move === "right" ? intent.move : null;
      if (gone && choice) {
        setDecisions((current) => ({ ...current, [gone.id]: choice }));
        onDecide?.(gone, choice);
      }
      if (intent?.person) playWhoosh({ pitch: choice === "left" ? 0.92 : 1.05 });
      setAnnouncement(
        gone && choice && choices ? `${t("decided", { choice: choices[choice], card: gone.label })} ${where}` : where,
      );
    } else if (index === before - 1) {
      const back = cards[index];
      if (back) {
        setAnnouncement(t("wentBack", { card: back.label }));
      }
      if (intent?.person) playPop();
    } else {
      setAnnouncement(where);
    }
  }, [index, cards, choices, onDecide, playPop, playWhoosh, t]);

  const handleIndexChange = (next: number, details: ChangeDetails<CardStackReason>) => {
    onIndexChange?.(next, details);
    if (details.canceled) return;
    const pending = pendingRef.current;
    pendingRef.current = null;
    const move: Move =
      details.reason === "choose-left" ? "left" : details.reason === "choose-right" ? "right" : details.reason;
    intentRef.current = {
      move,
      side: pending?.side ?? (move === "left" ? "left" : "right"),
      velocity: pending?.velocity ?? KEY_SPEED,
      person: details.source !== "agent",
      at: performance.now(),
    };
    if (indexProp === undefined) setOwn(next);
  };

  /** A person's move: remember how it was meant, then ask the primitive. */
  const request = (move: Move, velocity: number, side: CardStackChoice, event?: Event) => {
    pendingRef.current = { velocity, side };
    try {
      return controller.move(move, event) === true;
    } catch {
      return false;
    } finally {
      pendingRef.current = null;
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    props.onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    let move: Move | null = null;
    if (event.key === "Backspace" || (event.key === "ArrowLeft" && !choices)) move = "back";
    else if (event.key === "ArrowLeft") move = "left";
    else if (event.key === "ArrowRight") move = choices ? "right" : "next";
    if (!move) return;
    event.preventDefault();
    request(move, KEY_SPEED, move === "left" ? "left" : "right", event.nativeEvent);
  };

  const ended = index >= cards.length;
  const counts = choices
    ? (["left", "right"] as const).map((side) => ({
        side,
        label: choices[side],
        count: cards.filter((card) => decisions[card.id] === side).length,
      }))
    : [];

  const pill = cn(
    "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium",
    "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
    "active:scale-(--press-scale) motion-reduce:active:scale-100",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  );

  return (
    <CardStackRoot
      {...props}
      index={index}
      cards={cards.map((card) => card.label)}
      choices={choices ?? null}
      decisions={cards.flatMap((card) =>
        decisions[card.id] && choices ? [{ card: card.label, choice: choices[decisions[card.id] as CardStackChoice] }] : [],
      )}
      controller={controller}
      onIndexChange={handleIndexChange}
      onKeyDown={onKeyDown}
      tabIndex={0}
      aria-label={ariaLabel ?? label}
      aria-roledescription={t("roleDescription")}
      aria-describedby={describedBy ? `${describedBy} ${hintId}` : hintId}
      className={cn(
        "group/stack flex w-full max-w-sm flex-col items-center gap-5 rounded-2xl outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        className,
      )}
    >
      <span id={hintId} hidden>
        {choices ? t("hintChoices", { left: choices.left, right: choices.right }) : t("hintPlain")}
      </span>
      <div ref={stackRef} className="grid w-full" style={{ paddingBottom: (depth - 1) * DEPTH_Y }}>
        {cards.map((card, place) => (
          <StackCard
            key={card.id}
            card={card}
            offset={place - index}
            depth={depth}
            decision={decisions[card.id]}
            choices={choices}
            reduced={reduced}
            intentRef={intentRef}
            onThrow={(move, velocity, side) => request(move, velocity, side)}
          />
        ))}
        <motion.div
          initial={false}
          animate={ended ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduced ? 1 : 0.96 }}
          transition={{ duration: ended ? 0.28 : 0.12, delay: ended ? 0.12 : 0, ease: EASE_OUT }}
          inert={!ended}
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-6 text-center [grid-area:1/1]"
        >
          {endState ?? (
            <>
              <p className="text-base font-semibold text-foreground">{t("endTitle")}</p>
              {counts.length ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {counts.map(({ side, label: name, count }) => (
                    <span
                      key={side}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full bg-foreground/6 px-3 text-xs font-medium text-foreground"
                    >
                      {name}
                      <span className="tabular-nums text-muted-foreground">{count}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </motion.div>
      </div>

      {/* How far through the pile, as a line that fills. */}
      <div aria-hidden="true" className="h-1 w-full max-w-40 overflow-hidden rounded-full bg-surface-3">
        <motion.div
          className="h-full origin-left rounded-full bg-foreground/70"
          initial={false}
          animate={{ scaleX: cards.length ? index / cards.length : 0 }}
          transition={reduced ? { duration: 0 } : SPRING_LAYOUT}
        />
      </div>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: the row only notes whether focus is on one of its buttons; each button handles its own press. */}
      <div
        ref={controlsRef}
        className="flex items-center justify-center gap-2"
        onFocus={() => {
          controlsFocused.current = true;
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) controlsFocused.current = false;
        }}
      >
        {/* At the first card there is nothing to undo, so the button is not rendered; an empty slot of its size keeps the other buttons from shifting under the pointer once it appears. */}
        {index === 0 ? (
          <span aria-hidden="true" className="size-9 shrink-0" />
        ) : (
          <button
            type="button"
            aria-label={choices ? t("undo") : t("back")}
            onClick={(event) => request("back", KEY_SPEED, "right", event.nativeEvent)}
            className={cn(
              pill,
              CHIP,
              "w-9 px-0 text-muted-foreground hover:border-border-strong hover:text-foreground",
            )}
          >
            <Undo2 aria-hidden="true" className="size-4" />
          </button>
        )}
        {ended ? null : choices ? (
          (["left", "right"] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={(event) => request(side, KEY_SPEED, side, event.nativeEvent)}
              className={cn(
                pill,
                side === "left"
                  ? `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`
                  : `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`,
              )}
            >
              {choices[side]}
            </button>
          ))
        ) : (
          <button
            type="button"
            onClick={(event) => request("next", KEY_SPEED, "right", event.nativeEvent)}
            className={cn(pill, `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`)}
          >
            {t("next")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        )}
        {/* Balances the undo slot so the choices stay centred under the card. */}
        {ended ? null : <span aria-hidden="true" className="size-9 shrink-0" />}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </CardStackRoot>
  );
}

function StackCard({
  card,
  offset,
  depth,
  decision,
  choices,
  reduced,
  intentRef,
  onThrow,
}: {
  card: CardStackItem;
  offset: number;
  depth: number;
  decision?: CardStackChoice;
  choices?: CardStackChoices;
  reduced: boolean;
  intentRef: React.RefObject<Intent | null>;
  onThrow: (move: Move, velocity: number, side: CardStackChoice) => boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const rotate = useTransform(x, (value) => (reduced ? 0 : Math.max(-18, Math.min(18, value / 16))));
  const leftStamp = useTransform(x, [-120, -24], [1, 0]);
  const rightStamp = useTransform(x, [24, 120], [0, 1]);
  const top = offset === 0;
  const gone = offset < 0;
  const wasGone = useRef(gone);
  const width = () => ref.current?.offsetWidth ?? 320;

  const decisionRef = useRef(decision);
  decisionRef.current = decision;

  // Where the card belongs now, and how it gets there.
  useLayoutEffect(() => {
    const leaving = gone && !wasGone.current;
    const returning = !gone && wasGone.current;
    wasGone.current = gone;
    if (gone) {
      const intent = leaving ? intentRef.current : null;
      const side = intent?.side ?? decisionRef.current ?? "right";
      const target = (side === "left" ? -1 : 1) * ((ref.current?.offsetWidth ?? 320) * 1.25 + 80);
      if (!leaving || reduced) {
        x.jump(reduced ? 0 : target);
        return;
      }
      // A thrown card keeps the speed it was let go at, so a flick leaves fast
      // and a slow push glides off; a slow push gets a floor so it never crawls.
      const speed = Math.max(Math.abs(intent?.velocity ?? KEY_SPEED), MIN_SPEED);
      const controls = animate(x, target, { duration: Math.abs(target - x.get()) / speed, ease: "linear" });
      return () => controls.stop();
    }
    if (returning && !reduced) {
      const controls = animate(x, 0, SPRING_PANEL);
      return () => controls.stop();
    }
    if (!top || reduced) x.jump(0);
  }, [gone, top, reduced, x, intentRef]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const travel = info.offset.x;
    const speed = info.velocity.x;
    const thrown =
      Math.abs(travel) > width() * THROW_SHARE ||
      (Math.abs(speed) > THROW_SPEED && Math.sign(speed) === Math.sign(travel));
    const springBack = () => animate(x, 0, SPRING_PANEL);
    if (!thrown) {
      springBack();
      return;
    }
    const side: CardStackChoice = travel < 0 ? "left" : "right";
    // Refused, or an app that holds the index kept it: the card comes back.
    if (!onThrow(choices ? side : "next", speed, side)) {
      springBack();
      return;
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!wasGone.current) springBack();
      }),
    );
  };

  const shown = offset >= 0 && offset < depth;
  const layer = Math.min(Math.max(offset, 0), depth - 1);

  return (
    <motion.div
      ref={ref}
      inert={!top}
      aria-hidden={top ? undefined : true}
      aria-label={card.label}
      role="group"
      drag={top ? "x" : false}
      dragMomentum={false}
      onDragEnd={onDragEnd}
      initial={false}
      animate={{
        y: reduced ? 0 : layer * DEPTH_Y,
        scale: reduced ? 1 : 1 - layer * DEPTH_SCALE,
        opacity: gone ? 0 : shown ? 1 : 0,
      }}
      transition={
        reduced
          ? { default: { duration: 0 }, opacity: { duration: 0.16 } }
          : { ...SPRING_LAYOUT, opacity: { duration: gone ? 0.3 : 0.2, ease: EASE_OUT } }
      }
      style={{ x, rotate, zIndex: gone ? 101 : 100 - offset, transformOrigin: "50% 100%" }}
      className={cn(
        "relative [grid-area:1/1] touch-pan-y select-none rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs",
        top && "cursor-grab active:cursor-grabbing",
        !shown && "pointer-events-none",
        offset > 0 && "bg-surface-2",
      )}
    >
      {/* What a swipe each way means, rising with the drag. */}
      {choices ? (
        <>
          <motion.span
            aria-hidden="true"
            style={{ opacity: leftStamp }}
            className="pointer-events-none absolute top-4 right-4 rounded-full border border-current px-2.5 py-0.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
          >
            {choices.left}
          </motion.span>
          <motion.span
            aria-hidden="true"
            style={{ opacity: rightStamp }}
            className="pointer-events-none absolute top-4 left-4 rounded-full border border-current px-2.5 py-0.5 text-xs font-semibold tracking-wide text-success uppercase"
          >
            {choices.right}
          </motion.span>
        </>
      ) : null}
      {card.content}
    </motion.div>
  );
}
