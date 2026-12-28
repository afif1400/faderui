import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { componentPath } from "@/lib/component-paths";
import { groupItems, groupsOf } from "@/lib/library-groups";
import { Link } from "@/lib/navigation";

const LINK = "group/next inline-flex min-w-0 items-center gap-2.5 rounded-sm text-[19px] font-medium tracking-[-0.012em]";
const ARROW = "size-4.5 shrink-0 text-ink-3 transition-[color,translate] duration-200 group-hover/next:text-foreground motion-reduce:translate-none";

/** The item before this one and the one after, in the order of the list beside the page. */
export function PagePager({ category, slug }: { category: string; slug: string }) {
  const t = useTranslations("Docs.pager");
  const items = groupsOf(category).flatMap(groupItems);
  const at = items.findIndex((item) => item.slug === slug);
  const previous = items[at - 1];
  const next = items[at + 1];
  return (
    <nav aria-label={t("label")} className="flex items-center justify-between gap-6 border-t border-border pt-8">
      {previous ? (
        <Link href={componentPath(category, previous.slug)} rel="prev" className={LINK}>
          <ArrowLeft aria-hidden="true" className={`${ARROW} group-hover/next:-translate-x-0.5`} />
          <span className="truncate">{previous.name}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={componentPath(category, next.slug)} rel="next" className={LINK}>
          <span className="truncate">{next.name}</span>
          <ArrowRight aria-hidden="true" className={`${ARROW} group-hover/next:translate-x-0.5`} />
        </Link>
      ) : null}
    </nav>
  );
}
