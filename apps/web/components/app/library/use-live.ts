"use client";

import { type FocusEvent, type PointerEvent, useRef, useState } from "react";

/**
 * Whether a small version of a component can be used now. It can while a mouse
 * is over it or the keyboard is in it. The rest of the time it is out of the way:
 * a finger that scrolls the page past it changes nothing, and Tab goes from name
 * to name. The name is the first child of the element the handlers go on.
 */
export function useLive<Element extends HTMLElement>() {
  const [over, setOver] = useState(false);
  const [inside, setInside] = useState(false);
  const element = useRef<Element>(null);
  return {
    live: over || inside,
    handlers: {
      ref: element,
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === "mouse") setOver(true);
      },
      onPointerLeave: (event: PointerEvent) => {
        if (!event.buttons) return setOver(false);
        // Still dragging, a slider for one: it stays in use until the button is up.
        window.addEventListener("pointerup", () => setOver(element.current?.matches(":hover") ?? false), { once: true });
      },
      // A tap focuses the name as well. If that woke the component, the finger would
      // come up on another element than it went down on, and the link would get no click.
      onFocus: ({ currentTarget, target }: FocusEvent) =>
        setInside(!currentTarget.firstElementChild?.contains(target) || target.matches(":focus-visible")),
      onBlur: (event: FocusEvent) => setInside(event.currentTarget.contains(event.relatedTarget)),
    },
  };
}
