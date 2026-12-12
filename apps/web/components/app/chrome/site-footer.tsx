import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "use-intl";
import { BrandMark } from "@/components/app/chrome/brand-mark";
import { GithubIcon } from "@/components/app/icons";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { categoryPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";

const GITHUB_URL = "https://github.com/afif1400/faderui";

// A constant, not `new Date()`: prerendered HTML and the client must render the same year.
const COPYRIGHT_YEAR = 2026;

type FooterLink = { href: string; label: string };

/**
 * Site pages go through the router; anything else is a plain anchor, new tab
 * if off-site. Other props (a tooltip's ref and aria) reach the anchor.
 */
function FooterAnchor({
  href,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { href: string; children: ReactNode }) {
  if (href.startsWith("/") && !href.includes(".")) {
    return (
      <Link prefetch={false} href={href} {...props}>
        {children}
      </Link>
    );
  }
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer noopener" : undefined}
      {...props}
    >
      {children}
    </a>
  );
}

const LINK = "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground";
const ICON_BUTTON =
  "grid size-9 place-items-center rounded-[10px] text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground";

/**
 * The site footer: the wordmark with a line and the GitHub link, four short
 * link columns, and the copyright. Individual components are linked from
 * search, category pages and the sitemap, not from here.
 */
export function SiteFooter() {
  const t = useTranslations("Chrome");

  const columns: { id: string; title: string; links: FooterLink[] }[] = [
    {
      id: "library",
      title: t("footer.columns.library"),
      links: [
        { href: categoryPath("components"), label: t("header.components") },
        { href: categoryPath("micro-interactions"), label: t("header.micro-interactions") },
        { href: categoryPath("sounds"), label: t("header.sounds") },
      ],
    },
    {
      id: "learn",
      title: t("footer.columns.learn"),
      links: [
        { href: "/docs/getting-started", label: t("header.gettingStarted") },
        { href: "/docs/motion-patterns", label: t("header.motionGuides") },
        { href: "/docs/theme", label: t("docsPages.theming") },
        { href: "/changelog", label: t("header.changelog") },
      ],
    },
    {
      id: "agents",
      title: t("footer.columns.agents"),
      links: [
        { href: "/docs/ai-agents", label: t("footer.agentGuide") },
        { href: "/docs/ai-agents#mcp-server", label: t("footer.mcpServer") },
        { href: "/llms.txt", label: "llms.txt" },
      ],
    },
    {
      id: "faderui",
      title: t("footer.columns.faderui"),
      links: [
        { href: "/workbench", label: t("header.workbench") },
        { href: "/playground", label: t("header.playground") },
        { href: "/themes", label: t("header.themes") },
        { href: GITHUB_URL, label: t("footer.github") },
      ],
    },
  ];

  const socials = [
    { href: GITHUB_URL, label: "GitHub", icon: <GithubIcon className="size-4" /> },
  ];

  return (
    <footer className="mt-24 border-t border-border md:mt-30">
      <div className="site-wrap grid grid-cols-2 gap-x-8 gap-y-10 pt-10 pb-14 md:grid-cols-4 lg:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))]">
        {/* Brand: its own row until the columns fit beside it. */}
        <div className="col-span-2 max-w-sm md:col-span-4 lg:col-span-1">
          <Link prefetch={false} href="/" aria-label={t("header.home")} className="inline-flex rounded-md text-[18px] text-foreground">
            <BrandMark />
          </Link>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("footer.description")}</p>
          <ul className="mt-3 -ml-2 flex items-center gap-0.5">
            {socials.map((social) => (
              <li key={social.label}>
                <SiteTooltip content={social.label} side="top">
                  <FooterAnchor href={social.href} className={ICON_BUTTON}>
                    {social.icon}
                    <span className="sr-only">{social.label}</span>
                  </FooterAnchor>
                </SiteTooltip>
              </li>
            ))}
          </ul>
        </div>

        {columns.map((column) => (
          <nav key={column.id} aria-label={column.title}>
            <p className="text-[13px] font-medium text-ink-3">{column.title}</p>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <FooterAnchor href={link.href} className={LINK}>
                    {link.label}
                  </FooterAnchor>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="col-span-full border-t border-border pt-6 text-sm text-ink-3">
          <p>{t("footer.copyright", { year: COPYRIGHT_YEAR })}</p>
        </div>
      </div>
    </footer>
  );
}
