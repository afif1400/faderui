import { useTranslations } from "use-intl";
import { BrandMark } from "@/components/app/chrome/brand-mark";
import { Link } from "@/lib/navigation";

/** Slim footer that closes the content column on docs pages. */
export function DocsFooter() {
  const t = useTranslations("Chrome");
  // `page` links go through the router; external URLs and machine endpoints
  // (RSS, llms.txt) are plain anchors.
  const links = [
    { href: "/docs/getting-started", label: t("docsPages.gettingStarted"), page: true },
    { href: "https://github.com/afif1400/faderui", label: "GitHub" },
    { href: "/changelog", label: t("docsPages.changelog"), page: true },
    { href: "/changelog/rss.xml", label: "RSS" },
    { href: "/docs/ai-agents", label: t("docsPages.forCodingAgents"), page: true },
    { href: "/llms.txt", label: "llms.txt" },
  ];

  return (
    <footer className="mt-24 flex flex-col gap-4 border-t border-border pt-8 pb-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <Link prefetch={false} href="/" aria-label={t("header.home")} className="rounded-md text-[17px] text-foreground">
          <BrandMark />
        </Link>
        <span className="hidden md:inline">{t("footer.docsTagline")}</span>
      </div>
      <nav aria-label={t("footer.label")}>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((item) => {
            const external = item.href.startsWith("http");
            return (
              <li key={item.href}>
                {item.page ? (
                  <Link prefetch={false} href={item.href} className="rounded-sm transition-colors hover:text-foreground">
                    {item.label}
                  </Link>
                ) : (
                  <a
                    href={item.href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer noopener" : undefined}
                    className="rounded-sm transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </footer>
  );
}
