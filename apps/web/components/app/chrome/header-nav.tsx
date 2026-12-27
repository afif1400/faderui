"use client";

import {
  AudioLines,
  BookOpen,
  type LucideIcon,
  Palette,
  Pointer,
  ScrollText,
  SlidersHorizontal,
  Spline,
} from "lucide-react";
import { useTranslations } from "use-intl";
import { MorphNav, type MorphNavItem } from "@/components/app/chrome/morph-nav";
import { categoryPath } from "@/lib/component-paths";
import { cn } from "@/lib/utils";

/** The three v1 sections the top bar links directly, in order. */
export const MAIN_SECTIONS = [
  { slug: "components", key: "components" },
  { slug: "micro-interactions", key: "micro-interactions" },
  { slug: "sounds", key: "sounds" },
] as const;

const GETTING_STARTED = "/docs/getting-started";

/** Everything else the top bar reaches, under More. */
export const MORE_LINKS = [
  { key: "gettingStarted", href: GETTING_STARTED, icon: BookOpen },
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

const HOME_LINK = "px-2 text-[15px] font-medium text-foreground md:px-4 md:text-base";

/** The home page's shorter menu, at the end of its bar: the two places most people want, and the rest under More. */
export function HomeNav() {
  const t = useTranslations("Chrome.header");
  const more = [
    { key: "micro-interactions", href: categoryPath("micro-interactions"), icon: Pointer },
    { key: "sounds", href: categoryPath("sounds"), icon: AudioLines },
    { key: "themes", href: "/themes", icon: Palette },
    ...MORE_LINKS.filter(({ key }) => key !== "gettingStarted"),
  ] as const;

  return (
    <MorphNav
      align="end"
      entries={[
        {
          kind: "link",
          id: "components",
          label: t("components"),
          href: categoryPath("components"),
          active: false,
          className: HOME_LINK,
        },
        {
          kind: "link",
          id: "docs",
          label: t("docs"),
          href: GETTING_STARTED,
          active: false,
          // The narrowest screens have no room for it, and the phone menu has it too.
          className: cn(HOME_LINK, "max-[21.5rem]:hidden"),
        },
        {
          kind: "menu",
          id: "more",
          label: t("more"),
          items: more.map(({ key, href, icon: Icon }) => ({
            href,
            title: t(key),
            description: t(`menu.${key}`),
            icon: <Icon />,
          })),
          active: false,
          // The phone menu has these.
          className: cn(HOME_LINK, "max-md:hidden"),
        },
      ]}
    />
  );
}
