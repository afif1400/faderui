import type { ReactNode } from "react";

/**
 * Primary home display headline set in tight-tracked Geist SemiBold.
 */
export function HeroHeadline({ children }: { children: ReactNode }) {
  return <h1 className="hero-headline font-sans text-foreground">{children}</h1>;
}
