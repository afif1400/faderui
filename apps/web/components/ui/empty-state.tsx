"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts, type PartProps, renderElement } from "@ui-sdk/react/primitive";
import { motion, type Variants } from "motion/react";
import { type ComponentProps, createContext, useContext, useEffect, useMemo, useState } from "react";
import { EASE_OUT, SPRING_LAYOUT, SPRING_PANEL } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMotionPresets } from "@/lib/motion";
import { withClasses } from "@/lib/with-classes";

/** What a button or link is called, the way a screen reader says it. */
const nameOf = (el: HTMLElement) => (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();

const defineEmptyState = (offered: "run"[]) =>
  definePrimitive({
    name: "empty-state",
    options: {},
    state: () => ({ hasActions: false }),
    api: (context) => {
      const actions = () => [...(context.element("actions")?.querySelectorAll<HTMLElement>("button, a[href]") ?? [])];
      return {
        /** The actions on offer, read from the page. */
        actions: () => actions().map((el) => ({ value: nameOf(el), label: nameOf(el) })),
        /** Presses one of the actions, by its name. */
        run: (name: string) => {
          const action = actions().find((el) => nameOf(el) === name);
          if (!action) {
            const names = actions().map(nameOf);
            throw new Error(`No action "${name}". ${names.length > 0 ? `Actions: ${names.join(", ")}.` : "There are none."}`);
          }
          if (action.getAttribute("aria-busy") === "true") throw new Error(`"${name}" is still running.`);
          if (action.matches(":disabled, [aria-disabled=true]")) throw new Error(`"${name}" is not available now.`);
          action.click();
        },
      };
    },
    slots: (slot) => ({
      root: slot({}),
      media: slot({}),
      title: slot({}),
      description: slot({}),
      actions: slot({
        bind: (_el, { store }) => {
          store.set({ hasActions: true });
          return () => store.set({ hasActions: false });
        },
      }),
    }),
    agent: {
      actions: offered,
      items: (api) => api.actions(),
      closed: true,
      shown: (state) => state.hasActions === offered.length > 0,
    },
  });

const PART_TAGS = { root: "div", media: "div", title: "h3", description: "p", actions: "div" } as const;

const {
  Root: RootPart,
  Media: MediaPart,
  Title: TitlePart,
  Description: DescriptionPart,
  Actions: ActionsPart,
} = createParts(defineEmptyState(["run"]), PART_TAGS);

// UI SDK fixes a primitive's actions when it is defined. So there are two that
// differ in nothing else and sit on the same elements, and `shown` picks one: an
// agent is only offered `run` where EmptyStateActions is there.
const FixedParts = createParts(defineEmptyState([]), PART_TAGS);

/** Draws the element the app gave `render`, or a div, so the arrival plays on either one. */
const MotionElement = motion.create(({ render, ...props }: PartProps<"div">) => renderElement("div", props, render));

/**
 * Reduced motion: in place from the start, only faded in. The place is spelled
 * out, because the server cannot know and sends the part where its arrival starts.
 */
const FADE: Variants = {
  hidden: { opacity: 0, y: 0, scale: 1 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 0, opacity: { duration: 0.2, ease: EASE_OUT } } },
};

/** Text and actions rise into place one after another. */
const RISE: Variants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: SPRING_PANEL },
};

/** Takes one turn in the order; the faders then keep their own time. */
const TOGETHER: Variants = { hidden: {}, shown: {}, lean: {} };

/** A picture of your own lands a little large. */
const LAND: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.86 },
  shown: { opacity: 1, y: 0, scale: 1, transition: SPRING_PANEL },
};

/** The icon comes down its channel, and gives a little under the pointer. */
const CAP: Variants = {
  hidden: { opacity: 0, y: -14, scale: 0.86 },
  shown: { opacity: 1, y: 0, scale: 1, transition: SPRING_PANEL },
  lean: { opacity: 1, y: -3, scale: 1, transition: SPRING_LAYOUT },
};

/** The channel the icon rides in. */
const RAIL: Variants = {
  hidden: { opacity: 0, scaleY: 0.5 },
  shown: { opacity: 1, scaleY: 1, transition: SPRING_PANEL },
};

/** Height of a small fader's cap, px. */
const CAP_PX = 6;

/**
 * The faders beside the icon, from the left: place from the middle and length in
 * px, strength, and the share of the way up their cap goes under the pointer.
 */
const FADERS = [
  { x: -82, length: 30, opacity: 0.4, level: 0.5 },
  { x: -64, length: 42, opacity: 0.7, level: 0.75 },
  { x: -46, length: 54, opacity: 1, level: 0.4 },
  { x: 46, length: 54, opacity: 1, level: 0.65 },
  { x: 64, length: 42, opacity: 0.7, level: 0.35 },
  { x: 82, length: 30, opacity: 0.4, level: 0.6 },
].map(({ x, length, opacity, level }) => {
  // The ones next to the icon go first.
  const delay = Math.abs(x) / 1000;
  const up = (share: number) => -share * (length - CAP_PX);
  const channel: Variants = {
    hidden: { opacity: 0, scaleY: 0.5 },
    shown: { opacity, scaleY: 1, transition: { ...SPRING_PANEL, delay } },
    lean: { opacity, scaleY: 1 },
  };
  // Every fader is pulled all the way down: there is nothing to hear yet.
  const cap: Variants = {
    hidden: { y: up(0.9) },
    // Later than its channel, so the way down is seen and not lost in the fade.
    shown: { y: 0, transition: { ...SPRING_LAYOUT, delay: delay + 0.1 } },
    lean: { y: up(level), transition: SPRING_LAYOUT },
  };
  const fade: Variants = {
    hidden: { opacity: 0, scaleY: 1 },
    shown: { opacity, scaleY: 1, transition: { duration: 0, opacity: { duration: 0.2, ease: EASE_OUT } } },
  };
  const down: Variants = { hidden: { y: 0 }, shown: { y: 0, transition: { duration: 0 } } };
  return { x, length, moving: { channel, cap }, still: { channel: fade, cap: down } };
});

/** Long enough for the last part to be in place. */
const ARRIVAL_MS = 500;

const ReducedContext = createContext(false);

export type EmptyStateProps = ComponentProps<typeof RootPart> & {
  /** Play the arrival when it appears. Default: true */
  arrive?: boolean;
};

/**
 * A place with nothing in it yet: a picture, a title, a line of help and one
 * or two actions, arriving in order. An agent can read what it says and press
 * its actions by name.
 */
export function EmptyState({ arrive = true, render, className, children, ...props }: EmptyStateProps) {
  const { reduced } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  // A pointer that already rests here must not move the faders before they are down.
  // A timer, because no arrival runs, or reports its end, inside a presence that skips the first one.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), ARRIVAL_MS);
    return () => clearTimeout(timer);
  }, []);
  const sequence = useMemo<Variants>(
    () => ({ hidden: {}, shown: { transition: { staggerChildren: reduced ? 0 : 0.06 } } }),
    [reduced],
  );

  return (
    <ReducedContext.Provider value={reduced}>
      <RootPart
        {...props}
        render={
          <FixedParts.Root
            render={
              <MotionElement
                render={render}
                variants={sequence}
                initial={arrive ? "hidden" : false}
                animate="shown"
                whileHover={settled && hoverCapable && !reduced ? "lean" : undefined}
              />
            }
          />
        }
        className={withClasses(className, "flex w-full flex-col items-center px-6 py-10 text-center")}
      >
        {children}
      </RootPart>
    </ReducedContext.Provider>
  );
}

export type EmptyStateMediaProps = ComponentProps<typeof MediaPart> & {
  /** Put the icon on a tile that rides the middle of a row of faders; turn it off for a picture of your own. Default: true */
  tile?: boolean;
};

/** The icon or picture above the title. It is decoration, so screen readers skip it. */
export function EmptyStateMedia({ tile = true, render, className, children, ...props }: EmptyStateMediaProps) {
  const reduced = useContext(ReducedContext);
  return (
    <MediaPart
      aria-hidden="true"
      {...props}
      render={<MotionElement render={render} variants={tile ? TOGETHER : reduced ? FADE : LAND} />}
      className={withClasses(
        className,
        tile ? "relative mb-5 flex h-20 w-45 items-center justify-center" : "relative mb-6",
      )}
    >
      {tile ? (
        <>
          {FADERS.map(({ x, length, moving, still }) => {
            const { channel, cap } = reduced ? still : moving;
            return (
              <motion.span
                key={x}
                variants={channel}
                className="absolute left-1/2 flex w-4 items-end justify-center"
                style={{ height: length, marginLeft: x - 8 }}
              >
                <span className="absolute inset-y-0 w-0.5 rounded-full bg-foreground/20" />
                <motion.span
                  variants={cap}
                  className="relative w-full rounded-full bg-muted-foreground"
                  style={{ height: CAP_PX }}
                />
              </motion.span>
            );
          })}
          <motion.span
            variants={reduced ? FADE : RAIL}
            className="absolute inset-y-0 left-1/2 -ml-px w-0.5 rounded-full bg-foreground/20"
          />
          <motion.span
            variants={reduced ? FADE : CAP}
            className="relative inline-flex size-14 items-center justify-center rounded-2xl border border-border-strong bg-card text-foreground shadow-sm [&_svg]:size-6 [&_svg]:stroke-[1.5]"
          >
            {typeof children === "function" ? children({}) : children}
          </motion.span>
        </>
      ) : (
        children
      )}
    </MediaPart>
  );
}

const HEADINGS = { 2: motion.h2, 3: motion.h3, 4: motion.h4 };

export type EmptyStateTitleProps = ComponentProps<typeof TitlePart> & {
  /** Heading level, to fit the page around it. Default: 3 */
  level?: 2 | 3 | 4;
};

/** What is missing, in a few words. */
export function EmptyStateTitle({ level = 3, render, className, ...props }: EmptyStateTitleProps) {
  const reduced = useContext(ReducedContext);
  const Heading = HEADINGS[level];
  return (
    <TitlePart
      {...props}
      render={<FixedParts.Title render={render ?? <Heading variants={reduced ? FADE : RISE} />} />}
      className={withClasses(className, "text-balance font-semibold text-base text-foreground")}
    />
  );
}

export type EmptyStateDescriptionProps = ComponentProps<typeof DescriptionPart>;

/** What to do next, in a sentence. */
export function EmptyStateDescription({ render, className, ...props }: EmptyStateDescriptionProps) {
  const reduced = useContext(ReducedContext);
  return (
    <DescriptionPart
      {...props}
      render={<FixedParts.Description render={render ?? <motion.p variants={reduced ? FADE : RISE} />} />}
      className={withClasses(className, "mt-1.5 max-w-xs text-pretty text-muted-foreground text-sm")}
    />
  );
}

export type EmptyStateActionsProps = ComponentProps<typeof ActionsPart>;

/** One or two buttons or links. An agent presses them by the names they show. */
export function EmptyStateActions({ render, className, ...props }: EmptyStateActionsProps) {
  const reduced = useContext(ReducedContext);
  return (
    <ActionsPart
      {...props}
      render={<FixedParts.Actions render={render ?? <motion.div variants={reduced ? FADE : RISE} />} />}
      className={withClasses(className, "mt-5 flex flex-wrap items-center justify-center gap-2")}
    />
  );
}
