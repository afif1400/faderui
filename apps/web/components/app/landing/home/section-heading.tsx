import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The home page's column: 1296px at most, with a gutter that grows with the screen. */
export const WRAP = "mx-auto w-full max-w-[calc(81rem+2*clamp(1rem,4vw,3rem))] px-[clamp(1rem,4vw,3rem)]";

/** Top margin between home sections. */
export const SECTION_GAP = "mt-20 sm:mt-28";

/** A large Anybody heading for a home section, with a line under it and an optional control beside it. */
export function SectionHeading({
  id,
  title,
  children,
  action,
  className,
  as: Heading = "h2",
}: {
  id: string;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5", className)}>
      <div className="min-w-0 max-w-[46rem]">
        <Heading
          id={id}
          className="text-balance font-display text-[clamp(1.75rem,2.9vw,2.45rem)] leading-[1.06] tracking-[-0.025em] [font-variation-settings:'wdth'_102,'wght'_560]"
        >
          {title}
        </Heading>
        {children ? (
          <p className="mt-2.5 max-w-[40em] text-pretty text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">{children}</p>
        ) : null}
      </div>
      {action ? <div className="min-w-0 max-w-full">{action}</div> : null}
    </div>
  );
}
