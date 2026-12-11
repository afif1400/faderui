import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { AnchorHeading } from "@/components/app/docs/heading-anchor";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export type Crumb = { name: string; href?: string };
export type Neighbor = { name: string; href: string };

/** Keyboard focus on the docs pages: the accent, which keeps 3:1 in both themes. */
export const DOC_FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** The 11px control shape of the docs pages: toolbar buttons, pager links. */
export const DOC_CONTROL = cn(
  "inline-flex h-[34px] shrink-0 items-center gap-2 rounded-[11px] border border-border bg-card px-3 text-[13.5px] font-medium text-muted-foreground transition-colors duration-150 hover:border-border-strong hover:text-foreground",
  DOC_FOCUS,
);

/**
 * The row above a docs page: where it sits (Home / category / page) and,
 * on the right, the previous and next pages. The names hide on phones; the
 * links keep them in their accessible names.
 */
export function DocCrumbs({
  items,
  prev,
  next,
}: {
  items: Crumb[];
  prev?: Neighbor;
  next?: Neighbor;
}) {
  const t = useTranslations("Docs.component");
  const tp = useTranslations("Docs.pager");
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 text-sm">
      <nav aria-label={t("breadcrumb")} className="min-w-0">
        <ol className="flex flex-wrap items-center gap-2 text-ink-3">
          {items.map((item, index) => (
            <li key={item.name} className="flex min-w-0 items-center gap-2">
              {index > 0 ? (
                <span aria-hidden="true" className="text-border-strong">
                  /
                </span>
              ) : null}
              {item.href ? (
                <Link
                  href={item.href}
                  className={cn("rounded-sm transition-colors hover:text-foreground", DOC_FOCUS)}
                >
                  {item.name}
                </Link>
              ) : (
                <span aria-current="page" className="truncate text-muted-foreground">
                  {item.name}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {prev || next ? (
        // A plain group, not a second `nav`: the pager at the foot of the
        // page is the landmark.
        <div className="flex gap-2">
          {prev ? (
            <Link
              href={prev.href}
              rel="prev"
              aria-label={tp("previousNamed", { name: prev.name })}
              className={DOC_CONTROL}
            >
              <ChevronLeft aria-hidden="true" className="size-3.5" />
              <span className="hidden max-w-48 truncate sm:inline">{prev.name}</span>
            </Link>
          ) : null}
          {next ? (
            <Link
              href={next.href}
              rel="next"
              aria-label={tp("nextNamed", { name: next.name })}
              className={DOC_CONTROL}
            >
              <span className="hidden max-w-48 truncate sm:inline">{next.name}</span>
              <ChevronRight aria-hidden="true" className="size-3.5" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Content and a rail. The rail sticks under the top bar on wide screens and
 * follows the content below that.
 */
export function DocColumns({
  children,
  rail,
  railLabel,
}: {
  children: ReactNode;
  rail: ReactNode;
  railLabel: string;
}) {
  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">{children}</div>
      <aside
        aria-label={railLabel}
        className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] scrollbar-hide lg:overflow-y-auto"
      >
        {rail}
      </aside>
    </div>
  );
}

/** The page title in wide Anybody, its one-line summary, and its tags. */
export function DocTitle({
  title,
  summary,
  children,
}: {
  title: string;
  summary?: string | null;
  /** Tags, badges and credit lines under the summary. */
  children?: ReactNode;
}) {
  return (
    <header id="overview" className="scroll-mt-24">
      <h1 className="font-display text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.92] font-extrabold tracking-[-0.03em] text-balance break-words text-foreground [font-stretch:118%]">
        {title}
      </h1>
      {summary ? (
        <p className="mt-4 max-w-[38em] text-[16.5px] text-pretty text-muted-foreground sm:text-lg">
          {summary}
        </p>
      ) : null}
      {children ? <div className="mt-5 flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

/** A small label under the title: the category, a New mark. */
export function DocTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[12.5px] text-muted-foreground">
      {children}
    </span>
  );
}

/** Section heading size on the docs pages: Anybody, a little wide. */
export const SECTION_HEADING =
  "font-display text-[26px] leading-[1.05] font-bold tracking-[-0.015em] text-foreground sm:text-[30px] [font-stretch:104%]";

/** One section of a docs page, with a linkable heading. */
export function DocSection({
  id,
  title,
  intro,
  children,
  className,
}: {
  id: string;
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("mt-18 scroll-mt-24", className)}>
      <AnchorHeading section={id} headingClassName={SECTION_HEADING}>
        {title}
      </AnchorHeading>
      {intro ? <div className="mt-2.5 max-w-[40em] text-muted-foreground">{intro}</div> : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}
