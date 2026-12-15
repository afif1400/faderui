import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The home page's column: 1296px at most, with a gutter that grows with the screen. */
export const WRAP = "mx-auto w-full max-w-[calc(81rem+2*clamp(1rem,4vw,3rem))] px-[clamp(1rem,4vw,3rem)]";

/** Generous vertical rhythm between major landing sections. */
export const SECTION_GAP = "mt-20 sm:mt-24 lg:mt-28";

/** Editorial section heading with optional small mono eyebrow, lede, and right action. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
  action,
  align = "left",
  className,
  as: Heading = "h2",
}: {
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  if (align === "center") {
    return (
      <div className={cn("mx-auto mb-10 flex max-w-[44rem] flex-col items-center text-center sm:mb-12", className)}>
        {eyebrow ? (
          <p className="mb-3 font-mono text-[11.5px] font-medium tracking-[0.12em] text-[var(--home-accent-ink)] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <Heading
          id={id}
          className="fader-display-ink text-balance font-sans text-[clamp(1.85rem,3.4vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.04em]"
        >
          {title}
        </Heading>
        {children ? (
          <p className="mt-3.5 max-w-[46ch] text-pretty text-[15.5px] leading-[1.65] text-muted-foreground sm:text-[16.5px]">
            {children}
          </p>
        ) : null}
        {action ? <div className="mt-6 max-w-full">{action}</div> : null}
      </div>
    );
  }

  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 sm:mb-10", className)}>
      <div className="min-w-0 max-w-[44rem]">
        {eyebrow ? (
          <p className="mb-2.5 font-mono text-[11.5px] font-medium tracking-[0.12em] text-[var(--home-accent-ink)] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <Heading
          id={id}
          className="fader-display-ink text-balance font-sans text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.06] font-semibold tracking-[-0.04em]"
        >
          {title}
        </Heading>
        {children ? (
          <p className="mt-3 max-w-[48ch] text-pretty text-[15px] leading-[1.65] text-muted-foreground sm:text-[16px]">
            {children}
          </p>
        ) : null}
      </div>
      {action ? <div className="min-w-0 max-w-full">{action}</div> : null}
    </div>
  );
}
