import { useTranslations } from "use-intl";
import { SideLink } from "@/components/app/chrome/side-list";
import { usePathname } from "@/lib/navigation";

const DOCS = [
  {
    key: "start",
    pages: [
      { key: "gettingStarted", href: "/docs/getting-started" },
      { key: "themeSetup", href: "/docs/theme" },
      { key: "themes", href: "/themes" },
    ],
  },
  { key: "ai", pages: [{ key: "aiAgents", href: "/docs/ai-agents" }] },
  {
    key: "motion",
    pages: [
      { key: "motionGuide", href: "/docs/motion-patterns" },
      { key: "playground", href: "/playground" },
    ],
  },
  { key: "project", pages: [{ key: "changelog", href: "/changelog" }] },
] as const;

/** The docs, the tools and the news, beside every one of their pages. */
export function DocsList() {
  const t = useTranslations("Chrome");
  const pathname = usePathname();
  return (
    <nav aria-label={t("docsList.label")} className="-ml-4 h-full overflow-y-auto pl-4">
      {DOCS.map((group) => (
        <div key={group.key} className="pb-6">
          <p className="flex h-8 items-center text-[13px] text-ink-3">{t(`docsList.${group.key}`)}</p>
          <ul>
            {group.pages.map(({ key, href }) => (
              <li key={key}>
                <SideLink href={href} current={pathname === href}>
                  {t(`pages.${key}`)}
                </SideLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
