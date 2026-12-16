import type { ClassValue } from "clsx";

import { cn } from "@/lib/utils";

/**
 * A part's own classes, then the app's `className`.
 *
 * UI SDK parts take `className` as a string or as a function of the part's
 * state. `cn()` alone drops a function, so the app's classes never arrive.
 * A string is merged right away. A function is merged each time UI SDK calls
 * it with the state.
 */
export function withClasses<State>(
  className: string | ((state: State) => string | undefined) | undefined,
  ...own: ClassValue[]
): string | ((state: State) => string) {
  return typeof className === "function" ? (state: State) => cn(...own, className(state)) : cn(...own, className);
}
