import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Counts up once a beat while the cell is on screen. */
export function useBeat(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => setBeat((current) => current + 1), ms);
    return () => clearInterval(timer);
  }, [ms, visible]);
  return { ref, beat };
}
