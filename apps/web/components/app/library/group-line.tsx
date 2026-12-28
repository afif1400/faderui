"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";
import { useSectionInView } from "@/components/app/use-section-in-view";
import { categoryPath } from "@/lib/component-paths";
import type { LibraryGroup } from "@/lib/library-groups";
import { Link } from "@/lib/navigation";

const LINK =
  "flex h-12 items-center rounded-sm text-[15px] font-medium text-ink-3 transition-colors hover:text-foreground aria-[current]:text-foreground focus-visible:-outline-offset-2";

/**
 * A page's groups in one line that stays under the header, for a screen with no
 * room for the side list. The one you are in is marked, and stays in sight.
 */
export function GroupLine({ groups, more = [] }: {
  groups: LibraryGroup[];
  /** Other shelves, after the groups. */
  more?: readonly ("components" | "micro-interactions" | "sounds")[];
}) {
  const t = useTranslations("Library.list");
  const names = useTranslations("Chrome.pages");
  const line = useRef<HTMLUListElement>(null);
  const at = useSectionInView(groups.map((group) => group.id));

  useEffect(() => {
    const current = at && line.current?.querySelector<HTMLElement>("[aria-current]");
    if (!current) return;
    // The one before it is just out of sight. The first has none, and stays in line with the page.
    line.current?.scrollTo({ left: current.parentElement?.previousElementSibling ? current.offsetLeft - 24 : 0 });
  }, [at]);

  return (
    <nav
      aria-label={t("groups")}
      className="sticky top-14 z-20 -mx-(--gutter) mt-6 bg-background/90 backdrop-blur-xl md:top-16 lg:hidden"
    >
      <ul
        ref={line}
        className="scrollbar-hide relative flex gap-6 overflow-x-auto px-(--gutter) [mask-image:linear-gradient(to_right,black_calc(100%-3.5rem),transparent)]"
      >
        {groups.map((group) => (
          <li key={group.id} className="shrink-0">
            <a href={`#${group.id}`} aria-current={at === group.id ? "true" : undefined} className={LINK}>
              {group.name}
            </a>
          </li>
        ))}
        {more.map((slug) => (
          <li key={slug} className="shrink-0">
            <Link href={categoryPath(slug)} prefetch={false} className={LINK}>
              {names(slug)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
