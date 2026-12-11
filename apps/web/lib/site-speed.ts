import { useSyncExternalStore } from "react";
import { setMotionSpeed } from "@/lib/motion-speed";

/** The top bar's Speed control. 1 is normal speed, 0.25 is a quarter of it. */
export const SPEED_MIN = 0.1;
export const SPEED_MAX = 2;

let speed = 1;
const listeners = new Set<() => void>();

export function getSiteSpeed() {
  return speed;
}

export function setSiteSpeed(next: number) {
  if (!Number.isFinite(next)) return;
  const clamped = Math.min(SPEED_MAX, Math.max(SPEED_MIN, next));
  if (clamped === speed) return;
  speed = clamped;
  setMotionSpeed(clamped);
  for (const listener of listeners) listener();
}

export function subscribeSiteSpeed(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current speed, for a scene that runs its own timers. Always 1 on the server. */
export function useSiteSpeed() {
  return useSyncExternalStore(subscribeSiteSpeed, getSiteSpeed, () => 1);
}
