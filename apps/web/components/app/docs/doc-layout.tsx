import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "use-intl";
import { AnchorHeading } from "@/components/app/docs/heading-anchor";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export type Crumb = { name: string; href?: string };
export type Neighbor = { name: string; href: string };

/** Whisper-subtle dot grid behind live preview stages, 22px apart. */
export const STAGE_DOTS: CSSProperties = {
  backgroundImage:
    "radial-gradient(color-mix(in oklab, var(--foreground) 5.5%, transparent) 1px, transparent 1.2px)",
  backgroundSize: "22px 22px",
  backgroundPosition: "11px 11px",
};

/** Keyboard focus on the docs pages: the theme ring, which keeps 3:1 in both modes. */
export const DOC_FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** The control shape of the docs pages: toolbar buttons, pager links. A 36 px pill. */
export const DOC_CONTROL = cn(
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:border-border-strong hover:text-foreground",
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
    <div className="flex items-center justify-between gap-4 text-sm">
      <nav aria-label={t("breadcrumb")} className="min-w-0">
        <ol className="flex min-w-0 items-center gap-2 text-ink-3">
          {items.map((item, index) => (
            // On one line at every width: the page name, which the title repeats, gives way first.
            <li key={item.name} className={cn("flex items-center gap-2", item.href ? "shrink-0" : "min-w-0")}>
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
              className={cn(DOC_CONTROL, "max-sm:w-9 max-sm:px-0")}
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
              className={cn(DOC_CONTROL, "max-sm:w-9 max-sm:px-0")}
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

/** The page title in crisp Geist SemiBold, optional top-right action, summary, and tags. */
export function DocTitle({
  title,
  summary,
  action,
  children,
}: {
  title: string;
  summary?: ReactNode;
  /** Top-right page action aligned with the title, such as CopyPage. */
  action?: ReactNode;
  /** Tags, badges and credit lines under the summary. */
  children?: ReactNode;
}) {
  return (
    <header id="overview" className="scroll-mt-24">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h1 className="font-sans text-[clamp(2rem,4vw,3.15rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance break-words text-foreground">
          {title}
        </h1>
        {action ? <div className="shrink-0 sm:pt-1">{action}</div> : null}
      </div>
      {summary ? (
        <p className="mt-3 max-w-[44em] text-[15.5px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
          {summary}
        </p>
      ) : null}
      {children ? <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

/** A small label under the title: the category, a New mark. */
export function DocTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}

/** Section heading size on the docs pages: crisp tight-tracked Geist. */
export const SECTION_HEADING =
  "font-sans text-[22px] leading-[1.14] font-semibold tracking-[-0.03em] text-foreground sm:text-[26px]";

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
