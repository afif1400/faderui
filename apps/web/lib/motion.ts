"use client";

import { type TargetAndTransition, type Transition, useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";
import {
  EASE_OUT,
  PRESS_SCALE,
  SPRING_LAYOUT,
  SPRING_PANEL,
  SPRING_PRESS,
  SPRING_SWAP,
} from "@/lib/ease";

/** Spring transition for button and control press feedback, falling back to a quick opacity curve under reduced motion. */
export function pressTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.12, ease: EASE_OUT } : SPRING_PRESS;
}

/** Spring transition for label, icon, and badge swaps inside controls. */
export function swapTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.14, ease: EASE_OUT } : SPRING_SWAP;
}

/** Spring transition for shared-layout indicators (tabs, segmented controls, switch thumbs). */
export function layoutTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.14, ease: EASE_OUT } : SPRING_LAYOUT;
}

/** Spring transition for surface entrances and drawers. */
export function panelTransition(reduced: boolean | null): Transition {
  return reduced ? { duration: 0.16, ease: EASE_OUT } : SPRING_PANEL;
}

/** Tactile tap scale that strips spatial movement when reduced motion is active. */
export function pressTap(reduced: boolean | null): TargetAndTransition | undefined {
  return reduced ? undefined : { scale: PRESS_SCALE };
}

const subscribeNever = () => () => {};

/**
 * Shared Motion language presets bound to the user's reduced-motion preference
 * and automatically scaled by the site Speed fader (`lib/motion-speed.ts`).
 */
export function useMotionPresets() {
  const prefersReduced = Boolean(useReducedMotion());
  // A server cannot know the preference, so the first render of server HTML
  // matches it and the preference applies right after. Client renders have it at once.
  const reduced = useSyncExternalStore(
    subscribeNever,
    () => prefersReduced,
    () => false,
  );
  return {
    reduced,
    press: pressTransition(reduced),
    swap: swapTransition(reduced),
    layout: layoutTransition(reduced),
    panel: panelTransition(reduced),
    tap: pressTap(reduced),
  };
}
