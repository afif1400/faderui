import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
const isClient = () => true;
const isServer = () => false;

/**
 * Whether the visitor asks for reduced motion, false until hydration. The
 * server can't know the setting, so the first client render matches the
 * server's HTML and the reduced version follows straight after.
 */
export function useReducedMotionAfterHydration() {
  const prefersReduced = useReducedMotion() ?? false;
  const hydrated = useSyncExternalStore(noSubscribe, isClient, isServer);
  return hydrated && prefersReduced;
}
