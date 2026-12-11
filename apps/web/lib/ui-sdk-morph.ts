"use client";

import { type KeyboardEvent, useCallback, useEffect, useState } from "react";
import type { OpenChange } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";

// What the popups that grow out of their trigger share, on UI
// SDK. A surface in the trigger and a surface in the panel carry one Motion
// `layoutId`, so the trigger grows into the panel and the panel folds back
// into it. UI SDK mounts and unmounts the panel; it waits only for browser
// animations, so the panel holds on `data-ending-style` for as long as the
// fold runs while the trigger's own surface, which UI SDK does not own,
// carries the fold and Motion crossfades the two surfaces.

/** No motion: a key opened or closed it. */
export const INSTANT = { duration: 0 } as const;

/**
 * A key opens and closes these popups at once, as it does every popup. A
 * click whose `detail` is 0 is one Enter or Space made on a button.
 */
export const byKeyboard = ({ reason, source, event }: OpenChange) =>
  reason === "escape-key" ||
  source === "keyboard" ||
  event instanceof KeyboardEvent ||
  (event instanceof MouseEvent && event.type === "click" && event.detail === 0);

/**
 * UI SDK's panel around the morphing surface. It brings no surface of its own
 * (a select's and a menu's panel keep the browser's popover box otherwise).
 * It leaves after the fold, on the morph spring's length: until then its
 * surface is the one the trigger's grows back from, and Motion fades it into
 * the trigger's. So the panel does not fade itself; it holds, at 0.999 so
 * there is a transition for UI SDK to wait for, and a reopen in that time
 * finds both surfaces still there. Reduced motion has no fold, so the panel
 * fades in and out instead.
 */
export const MORPH_PANEL_CLASS = cn(
  "m-0 overflow-visible border-0 bg-transparent p-0 text-foreground outline-none",
  "opacity-100 [transition-property:opacity] [transition-duration:var(--popup-fade-ms)] [transition-timing-function:var(--ease-fader-out)]",
  "data-ending-style:opacity-[0.999] data-ending-style:[transition-duration:var(--spring-morph-duration)] data-ending-style:[transition-timing-function:linear]",
  "data-instant:transition-none",
  "motion-reduce:[&[data-starting-style]:not([data-instant],[data-reopen])]:opacity-0",
  "motion-reduce:data-ending-style:opacity-0!",
  // The durations win over a page rule that zeroes every transition.
  "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
  "motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
);

/**
 * Whether the fold skips its motion, for the Motion transitions of both
 * surfaces: the panel's carries the open, the trigger's the close. `change`
 * goes in the open change callback. The mark a key leaves lasts for that one
 * change: two frames after an open it comes off, so a later close by the app
 * or a pointer folds again.
 *
 * `live` says whether the panel's surface belongs in the page: from an open
 * until `complete` (the popup's `onOpenChangeComplete`) reports the close
 * finished. A select keeps its list in the page, hidden, once a hover, a
 * focus or a close has prepared it; a surface left there would be the one
 * Motion grows the next open from, so that open would start at full size, or
 * from a surface that is not drawn.
 */
export function useMorphInstant(open: boolean) {
  const [instant, setInstant] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const change = useCallback((next: boolean, details: OpenChange) => {
    setInstant(byKeyboard(details));
    setLeaving(!next);
  }, []);
  const complete = useCallback((done: boolean) => {
    if (!done) setLeaving(false);
  }, []);
  useEffect(() => {
    if (!instant || !open) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setInstant(false));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [instant, open]);
  return { instant, change, live: open || leaving, complete };
}

/**
 * A closed select's trigger answers what a plain button does and no more:
 * the arrow keys open it, and Enter and Space press the button. UI SDK's
 * Home and End would open it on an end item, and typing would change the
 * value unseen; those are not passed on, so the page keeps its own Home
 * and End. Open, every key reaches UI SDK.
 */
export function closedTriggerKeys(open: boolean, uiSdk: ((event: KeyboardEvent<HTMLElement>) => void) | undefined) {
  return (event: KeyboardEvent<HTMLElement>) => {
    if (open || event.key === "ArrowDown" || event.key === "ArrowUp") uiSdk?.(event);
  };
}

/**
 * Alt with an arrow moves one option: UI SDK's select
 * would pick and close on Alt+ArrowUp and ignore Alt+ArrowDown. Goes in the
 * panel's capture phase: it stops the key and sends the plain arrow in its
 * place, so UI SDK moves its own highlight. Returns whether it took the key.
 */
export function altArrowStep(event: KeyboardEvent<HTMLElement>) {
  if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return false;
  event.preventDefault();
  event.stopPropagation();
  event.target.dispatchEvent(new globalThis.KeyboardEvent("keydown", { key: event.key, bubbles: true, cancelable: true }));
  return true;
}
