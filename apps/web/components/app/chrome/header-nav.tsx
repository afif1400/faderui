import { useTranslations } from "use-intl";
import { categoryPath, isDocsPath, isTopLevelPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** The site has two places, the library and the docs. The rest is in the list beside each. */
const PLACES = [
  { name: "pages.components", href: categoryPath("components"), holds: isTopLevelPath },
  // The narrowest screens have no room for it, and the menu has it too.
  { name: "header.docs", href: "/docs/getting-started", holds: isDocsPath, className: "max-[21.5rem]:hidden" },
] as const;

export function HeaderNav({ pathname }: { pathname: string }) {
  const t = useTranslations("Chrome");
  // On a page outside both, neither one steps back.
  const placed = PLACES.some((place) => place.holds(pathname));
  return (
    <nav aria-label={t("header.label")}>
      <ul className="flex items-center">
        {PLACES.map(({ name, href, holds, ...place }) => (
          <li key={name} className={"className" in place ? place.className : undefined}>
            <Link
              href={href}
              aria-current={holds(pathname) ? (pathname === href ? "page" : "true") : undefined}
              className={cn(
                "inline-flex h-9 items-center rounded-full px-2 text-[15px] font-medium transition-colors md:px-4 md:text-base",
                placed && !holds(pathname) ? "text-muted-foreground hover:text-foreground" : "text-foreground",
              )}
            >
              {t(name)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
