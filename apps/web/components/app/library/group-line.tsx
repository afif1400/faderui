"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { categoryPath } from "@/lib/component-paths";
import type { LibraryGroup } from "@/lib/library-groups";
import { Link } from "@/lib/navigation";

/** How far under the header a group's title counts as reached, px. */
const REACHED = 180;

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
  const [at, setAt] = useState(groups[0]?.id);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      const reached = groups.filter(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top < REACHED;
      });
      setAt((reached.at(-1) ?? groups[0])?.id);
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    later();
    window.addEventListener("scroll", later, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
    };
  }, [groups]);

  useEffect(() => {
    const current = at && line.current?.querySelector<HTMLElement>("[aria-current]");
    if (current) line.current?.scrollTo({ left: current.offsetLeft - 24 });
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
