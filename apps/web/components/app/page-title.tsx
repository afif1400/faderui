import type { ReactNode } from "react";

/** The top of every page beside a list: its name, one line about it, and at most one action. */
export function PageTitle({ title, line, action, children }: {
  title: string;
  line?: ReactNode;
  action?: ReactNode;
  /** A credit or another short line under the first. */
  children?: ReactNode;
}) {
  return (
    <header id="overview" className="scroll-mt-24 pt-10 md:pt-16">
      <div className="flex items-start justify-between gap-6">
        <h1 className="min-w-0 text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] wrap-break-word md:text-[56px]">{title}</h1>
        {action ? <div className="shrink-0 pt-1 md:pt-4">{action}</div> : null}
      </div>
      {line ? (
        <p className="mt-3 max-w-[36em] text-[17px] leading-normal text-pretty text-muted-foreground md:text-lg">{line}</p>
      ) : null}
      {children}
    </header>
  );
}
