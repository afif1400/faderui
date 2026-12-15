"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { motion, type Variants } from "motion/react";
import { type ComponentProps, createContext, useContext, useEffect, useMemo, useState } from "react";
import { EASE_OUT, SPRING_LAYOUT, SPRING_PANEL } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** What a button or link is called, the way a screen reader says it. */
const nameOf = (el: HTMLElement) => (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();

const emptyStatePrimitive = definePrimitive({
  name: "empty-state",
  options: {},
  state: () => ({}),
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
    actions: slot({}),
  }),
  agent: { actions: ["run"], items: (api) => api.actions(), closed: true },
});

const {
  Root: RootPart,
  Media: MediaPart,
  Title: TitlePart,
  Description: DescriptionPart,
  Actions: ActionsPart,
} = createParts(emptyStatePrimitive, {
  root: "div",
  media: "div",
  title: "h3",
  description: "p",
  actions: "div",
});

/**
 * Reduced motion: in place from the start, only faded in. The place is spelled
 * out, because the server cannot know and sends the part where its arrival starts.
 */
const still = (place: { x?: number; y: number; rotate?: number; scale: number }): Variants => ({
  hidden: { opacity: 0, ...place },
  shown: { opacity: 1, ...place, transition: { duration: 0, opacity: { duration: 0.2, ease: EASE_OUT } } },
});
const FADE = still({ y: 0, scale: 1 });

/** Text and actions rise into place one after another. */
const RISE: Variants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: SPRING_PANEL },
};

/** Takes one turn in the order; the tile and its cards then keep their own time. */
const TOGETHER: Variants = { hidden: {}, shown: {}, lean: {} };

/** The front tile lands first, a little large. */
const LAND: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.86 },
  shown: { opacity: 1, y: 0, scale: 1, transition: SPRING_PANEL },
};

/** The cards behind it slide out from under the tile, and open a little more under the pointer. */
const fan = (side: -1 | 1): Variants => ({
  hidden: { opacity: 0, x: 0, y: 4, rotate: 0, scale: 0.86 },
  shown: { opacity: 1, x: side * 22, y: 3, rotate: side * 11, scale: 0.9, transition: { ...SPRING_LAYOUT, delay: 0.1 } },
  lean: { opacity: 1, x: side * 28, y: 1, rotate: side * 15, scale: 0.9, transition: SPRING_LAYOUT },
});
const CARDS = ([-1, 1] as const).map((side) => ({
  moving: fan(side),
  still: still({ x: side * 22, y: 3, rotate: side * 11, scale: 0.9 }),
}));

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
export function EmptyState({ arrive = true, className, children, ...props }: EmptyStateProps) {
  const { reduced } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  // A pointer that already rests here must not open the cards before the tile lands.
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
          <motion.div
            variants={sequence}
            initial={arrive ? "hidden" : false}
            animate="shown"
            whileHover={settled && hoverCapable && !reduced ? "lean" : undefined}
          />
        }
        className={cn("flex w-full flex-col items-center px-6 py-10 text-center", className)}
      >
        {children}
      </RootPart>
    </ReducedContext.Provider>
  );
}

const TILE_CLASS = "rounded-2xl border border-border bg-card";

export type EmptyStateMediaProps = ComponentProps<typeof MediaPart> & {
  /** Put the icon on a tile with two cards fanned out behind it; turn it off for a picture of your own. Default: true */
  tile?: boolean;
};

/** The icon or picture above the title. It is decoration, so screen readers skip it. */
export function EmptyStateMedia({ tile = true, className, children, ...props }: EmptyStateMediaProps) {
  const reduced = useContext(ReducedContext);
  return (
    <MediaPart
      aria-hidden="true"
      {...props}
      render={<motion.div variants={tile ? TOGETHER : reduced ? FADE : LAND} />}
      className={cn("relative mb-6", tile && "size-14", className)}
    >
      {tile ? (
        <>
          {CARDS.map((card, index) => (
            <motion.span
              // biome-ignore lint/suspicious/noArrayIndexKey: the two cards never change places
              key={index}
              variants={reduced ? card.still : card.moving}
              className={cn("absolute inset-0 shadow-xs", TILE_CLASS)}
            />
          ))}
          <motion.span
            variants={reduced ? FADE : LAND}
            className={cn(
              "absolute inset-0 inline-flex items-center justify-center text-foreground shadow-sm [&_svg]:size-6 [&_svg]:stroke-[1.5]",
              TILE_CLASS,
            )}
          >
            {children as ComponentProps<"span">["children"]}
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
export function EmptyStateTitle({ level = 3, className, ...props }: EmptyStateTitleProps) {
  const reduced = useContext(ReducedContext);
  const Heading = HEADINGS[level];
  return (
    <TitlePart
      render={<Heading variants={reduced ? FADE : RISE} />}
      {...props}
      className={cn("text-balance font-semibold text-base text-foreground", className)}
    />
  );
}

export type EmptyStateDescriptionProps = ComponentProps<typeof DescriptionPart>;

/** What to do next, in a sentence. */
export function EmptyStateDescription({ className, ...props }: EmptyStateDescriptionProps) {
  const reduced = useContext(ReducedContext);
  return (
    <DescriptionPart
      render={<motion.p variants={reduced ? FADE : RISE} />}
      {...props}
      className={cn("mt-1.5 max-w-xs text-pretty text-muted-foreground text-sm", className)}
    />
  );
}

export type EmptyStateActionsProps = ComponentProps<typeof ActionsPart>;

/** One or two buttons or links. An agent presses them by the names they show. */
export function EmptyStateActions({ className, ...props }: EmptyStateActionsProps) {
  const reduced = useContext(ReducedContext);
  return (
    <ActionsPart
      render={<motion.div variants={reduced ? FADE : RISE} />}
      {...props}
      className={cn("mt-5 flex flex-wrap items-center justify-center gap-2", className)}
    />
  );
}
