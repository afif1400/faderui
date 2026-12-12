import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import type { Neighbor } from "@/components/app/docs/doc-layout";
import { componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findCategory } from "@/lib/registry";
import { cn } from "@/lib/utils";

export type Neighbors = { prev?: Neighbor; next?: Neighbor };

/** Previous and next components in the category, in registry order. */
export function pagerNeighbors(category: string, slug: string): Neighbors {
  const items = findCategory(category)?.components ?? [];
  const index = items.findIndex((item) => item.slug === slug);
  if (index === -1) return {};
  const link = (item: (typeof items)[number] | undefined) =>
    item ? { name: item.name, href: componentPath(category, item.slug) } : undefined;
  return { prev: link(items[index - 1]), next: link(items[index + 1]) };
}

const LINK_CLASS =
  "group flex min-w-0 flex-col gap-1 bg-card px-5 py-4 outline-none transition-colors duration-150 hover:bg-surface-2/50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset";

/** Previous and next pages as one framed row, at the foot of a docs page. */
export function PagePager({ prev, next }: Neighbors) {
  const t = useTranslations("Docs.pager");
  if (!prev && !next) return null;

  return (
    <nav
      aria-label={t("label")}
      className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2"
    >
      {prev ? (
        <Link href={prev.href} rel="prev" className={LINK_CLASS}>
          <span className="flex items-center gap-1.5 text-[13px] text-ink-3">
            <ArrowLeft
              aria-hidden="true"
              className="size-3.5 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-none"
            />
            {t("previous")}
          </span>
          <span className="truncate font-sans text-base font-semibold tracking-[-0.02em] text-foreground">
            {prev.name}
          </span>
        </Link>
      ) : (
        <span aria-hidden="true" className="hidden bg-card sm:block" />
      )}
      {next ? (
        <Link href={next.href} rel="next" className={cn(LINK_CLASS, "sm:items-end sm:text-right")}>
          <span className="flex items-center gap-1.5 text-[13px] text-ink-3">
            {t("next")}
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-none"
            />
          </span>
          <span className="max-w-full truncate font-sans text-base font-semibold tracking-[-0.02em] text-foreground">
            {next.name}
          </span>
        </Link>
      ) : (
        <span aria-hidden="true" className="hidden bg-card sm:block" />
      )}
    </nav>
  );
}
