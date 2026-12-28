"use client";

import { Search } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { SideLink } from "@/components/app/chrome/side-list";
import { Input, InputClear, InputGroup } from "@/components/ui/input";
import { categoryPath, componentPath, topLevelCategory } from "@/lib/component-paths";
import { groupItems, LIBRARY_GROUPS } from "@/lib/library-groups";
import { Link, usePathname } from "@/lib/navigation";
import { findCategory } from "@/lib/registry";
import { cn } from "@/lib/utils";

const SHELVES = ["components", "micro-interactions", "sounds"] as const;

/**
 * The library beside its pages: the three shelves, then every item on the one
 * you are at, by group. Typing in the field looks through all three.
 */
export function LibraryList() {
  const t = useTranslations("Library");
  const names = useTranslations("Chrome.pages");
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const nav = useRef<HTMLElement>(null);

  // The item you are on is in sight, wherever in the list it is.
  useEffect(() => {
    const box = nav.current;
    const current = box?.querySelector<HTMLElement>("li [aria-current]");
    if (!pathname || !box || !current) return;
    const top = current.offsetTop - box.scrollTop;
    if (top < 32 || top > box.clientHeight - 88) box.scrollTop = current.offsetTop - box.clientHeight / 2;
  }, [pathname]);

  const at = topLevelCategory(pathname) ?? "components";
  const shelf = SHELVES.find((slug) => slug === at) ?? "components";
  const q = query.trim().toLowerCase();
  const groups = LIBRARY_GROUPS.filter((group) => q || group.category === shelf)
    .map((group) => ({
      ...group,
      items: groupItems(group).filter((item) => !q || item.name.toLowerCase().includes(q) || item.slug.includes(q)),
    }))
    .filter((group) => group.items.length);

  const openFirst = (event: KeyboardEvent) => {
    if (event.key === "Enter" && q) nav.current?.querySelector<HTMLElement>("li a")?.click();
  };

  return (
    <div className="flex h-full flex-col">
      <InputGroup className="-ml-4 w-[calc(100%+1rem)] shrink-0 border-transparent bg-surface-2 shadow-none hover:border-transparent">
        <Search aria-hidden="true" className="size-4 shrink-0 text-ink-3" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={openFirst}
          placeholder={t(`shelf.${shelf}.find`)}
          aria-label={t(`shelf.${shelf}.find`)}
          className="[&::-webkit-search-cancel-button]:hidden"
        />
        <InputClear />
      </InputGroup>
      <nav
        // Another shelf starts from its top.
        key={shelf}
        ref={nav}
        aria-label={t("list.label")}
        className="scrollbar-hide relative -ml-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pt-5 pb-16 pl-4 [mask-image:linear-gradient(to_bottom,transparent,black_20px,black_calc(100%-56px),transparent)]"
      >
        {q ? null : (
          <div className="pb-4">
            {SHELVES.map((slug) => (
              <SideLink
                key={slug}
                href={categoryPath(slug)}
                current={pathname === categoryPath(slug)}
                count={findCategory(slug)?.components.length}
              >
                {names(slug)}
              </SideLink>
            ))}
          </div>
        )}
        {groups.map((group) => (
          <div key={group.id} className="pt-3 pb-4">
            <p className={cn("flex h-8 items-center text-[13px]", !q && group.category === "micro-interactions" && "sr-only")}>
              <Link
                href={`${categoryPath(group.category)}#${group.id}`}
                prefetch={false}
                className="rounded-sm text-ink-3 transition-colors hover:text-foreground"
              >
                {group.name}
              </Link>
            </p>
            <ul>
              {group.items.map((item) => {
                const href = componentPath(group.category, item.slug);
                return (
                  <li key={item.slug}>
                    <SideLink href={href} current={pathname === href}>
                      {item.name}
                    </SideLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {groups.length ? null : (
          <p role="status" className="pt-3 text-sm text-ink-3">
            {t("list.none")}
          </p>
        )}
      </nav>
    </div>
  );
}
