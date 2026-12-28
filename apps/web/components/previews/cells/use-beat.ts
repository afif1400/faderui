import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Counts up once a beat while the cell is on screen. It stays at nought for people who asked for less motion. */
export function useBeat(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const reduced = useReducedMotion();
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!visible || reduced) return;
    const timer = setInterval(() => setBeat((current) => current + 1), ms);
    return () => clearInterval(timer);
  }, [ms, visible, reduced]);
  return { ref, beat };
}
