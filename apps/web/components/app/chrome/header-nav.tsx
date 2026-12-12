"use client";

import {
  BookOpen,
  type LucideIcon,
  ScrollText,
  SlidersHorizontal,
  Spline,
} from "lucide-react";
import { useTranslations } from "use-intl";
import { MorphNav, type MorphNavItem } from "@/components/app/chrome/morph-nav";
import { categoryPath } from "@/lib/component-paths";

/** The three v1 sections the top bar links directly, in order. */
export const MAIN_SECTIONS = [
  { slug: "components", key: "components" },
  { slug: "micro-interactions", key: "micro-interactions" },
  { slug: "sounds", key: "sounds" },
] as const;

/** Everything else the top bar reaches, under More. */
export const MORE_LINKS = [
  { key: "gettingStarted", href: "/docs/getting-started", icon: BookOpen },
  { key: "playground", href: "/playground", icon: SlidersHorizontal },
  { key: "motionGuides", href: "/docs/motion-patterns", icon: Spline },
  { key: "changelog", href: "/changelog", icon: ScrollText },
] as const satisfies readonly { key: string; href: string; icon: LucideIcon }[];

export function within(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The top bar's links: Components, Interactions, Sounds, Themes, then More. */
export function HeaderNav({ pathname, className }: { pathname: string; className?: string }) {
  const t = useTranslations("Chrome.header");
  const more: MorphNavItem[] = MORE_LINKS.map(({ key, href, icon: Icon }) => ({
    href,
    title: t(key),
    description: t(`menu.${key}`),
    icon: <Icon />,
    current: within(pathname, href),
  }));

  return (
    <MorphNav
      className={className}
      entries={[
        ...MAIN_SECTIONS.map(({ slug, key }) => {
          const href = categoryPath(slug);
          return { kind: "link" as const, id: slug, label: t(key), href, active: within(pathname, href) };
        }),
        {
          kind: "link",
          id: "themes",
          label: t("themes"),
          href: "/themes",
          active: within(pathname, "/themes"),
        },
        {
          kind: "menu",
          id: "more",
          label: t("more"),
          items: more,
          active: more.some((item) => item.current),
        },
      ]}
    />
  );
}
