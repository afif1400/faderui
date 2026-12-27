"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { BrandMark } from "@/components/app/chrome/brand-mark";
import { MAIN_SECTIONS, MORE_LINKS, within } from "@/components/app/chrome/header-nav";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { categoryPath } from "@/lib/component-paths";
import { Link, usePathname } from "@/lib/navigation";
import { registry } from "@/lib/registry";
import { cn } from "@/lib/utils";

type Destination = { href: string; label: string };

/** Category pages: where components are listed. */
const CATALOG = new Set(registry.map((category) => categoryPath(category.slug)));

const ROW =
  "flex h-10 items-center truncate rounded-lg px-3 text-sm transition-colors focus-visible:outline-offset-[-2px]";

/**
 * The phone menu: a v1 drawer with every place the top bar reaches, the
 * component categories first. It opens from the side its button is on, and
 * closes itself on desktop viewports.
 */
export function MobileNav({ side = "left", className }: { side?: "left" | "right"; className?: string }) {
  const t = useTranslations("Chrome");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger - close the drawer on any route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  const all: Destination[] = [
    ...MAIN_SECTIONS.map(({ slug, key }) => ({
      href: categoryPath(slug),
      label: t(`header.${key}`),
    })),
    { href: "/themes", label: t("header.themes") },
    ...MORE_LINKS.map(({ key, href }) => ({ href, label: t(`header.${key}`) })),
  ];
  const browse = all.filter((item) => CATALOG.has(item.href));
  const rest = all.filter((item) => !CATALOG.has(item.href));

  const close = () => setOpen(false);
  const list = (items: Destination[], label: string) => (
    <nav aria-label={label}>
      <ul className="grid grid-cols-2 gap-0.5">
        {items.map((item) => {
          const active = within(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  ROW,
                  active
                    ? "bg-surface-2 font-medium text-foreground"
                    : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className={className}>
      <button
        type="button"
        className={cn(BAR_ICON_BUTTON, side === "left" ? "-ml-2" : "-mr-2 text-foreground")}
        onClick={() => setOpen(true)}
        aria-label={t("mobileNav.open")}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Menu aria-hidden="true" />
      </button>
      <Drawer side={side} open={open} onOpenChange={setOpen}>
        <DrawerBackdrop />
        <DrawerContent className="w-72 gap-0 bg-background p-0">
          <DrawerTitle className="sr-only">{t("mobileNav.title")}</DrawerTitle>
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
            <Link
              href="/"
              onClick={close}
              aria-label={t("header.home")}
              className="rounded-md text-[19px] text-foreground"
            >
              <BrandMark />
            </Link>
            <SiteTooltip content={t("mobileNav.close")} side="bottom">
              <button
                type="button"
                className={BAR_ICON_BUTTON}
                onClick={close}
                aria-label={t("mobileNav.close")}
              >
                <X aria-hidden="true" />
              </button>
            </SiteTooltip>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-3 pb-8">
            {list(browse, t("mobileNav.browse"))}
            <div className="my-3 h-px bg-border" />
            {list(rest, t("mobileNav.more"))}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
