import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The home page's column: 1296px at most, with a gutter that grows with the screen. */
export const WRAP = "mx-auto w-full max-w-[calc(81rem+2*clamp(1rem,4vw,3rem))] px-[clamp(1rem,4vw,3rem)]";

/** Top margin between home sections. */
export const SECTION_GAP = "mt-20 sm:mt-28";

/** Crisp Geist section heading with concise supporting text and optional right action. */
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
      <div className="min-w-0 max-w-[42rem]">
        <Heading
          id={id}
          className="text-balance font-sans text-[clamp(1.65rem,2.75vw,2.25rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-foreground"
        >
          {title}
        </Heading>
        {children ? (
          <p className="mt-2.5 max-w-[44em] text-pretty text-[15px] leading-relaxed text-muted-foreground sm:text-[15.5px]">
            {children}
          </p>
        ) : null}
      </div>
      {action ? <div className="min-w-0 max-w-full">{action}</div> : null}
    </div>
  );
}
