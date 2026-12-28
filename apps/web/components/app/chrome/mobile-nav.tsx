"use client";

import { Menu, X } from "lucide-react";
import { type MouseEvent, useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { DocsList } from "@/components/app/chrome/docs-list";
import { GithubLink } from "@/components/app/chrome/github-link";
import { LibraryList } from "@/components/app/chrome/library-list";
import { SoundToggle } from "@/components/app/chrome/sound-toggle";
import { ThemeToggle } from "@/components/app/chrome/theme-toggle";
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { isDocsPath } from "@/lib/component-paths";
import { usePathname } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type Place = "library" | "docs";

/**
 * The menu where the screen has no room for a side list: the same two lists in a
 * drawer, opened at the one the page is in. It closes when a page is picked, and
 * by itself on a screen with room.
 */
export function MobileNav({ className }: { className?: string }) {
  const t = useTranslations("Chrome");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place>("library");

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger - close the drawer on any route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 64rem)");
    const closeOnWide = () => {
      if (wide.matches) setOpen(false);
    };
    closeOnWide();
    wide.addEventListener("change", closeOnWide);
    return () => wide.removeEventListener("change", closeOnWide);
  }, [open]);

  // The page you are on is in the list too: picking it goes nowhere, so the path can't close the menu.
  const closeOnPick = (event: MouseEvent) => {
    if ((event.target as Element).closest("a")) setOpen(false);
  };

  return (
    <div className={className}>
      <button
        type="button"
        className={cn(BAR_ICON_BUTTON, "-mr-2")}
        onClick={() => {
          setPlace(isDocsPath(pathname) ? "docs" : "library");
          setOpen(true);
        }}
        aria-label={t("mobileNav.open")}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Menu aria-hidden="true" />
      </button>
      <Drawer side="right" open={open} onOpenChange={setOpen}>
        <DrawerBackdrop />
        <DrawerContent className="w-[min(20rem,100vw-3rem)] gap-0 bg-background p-0">
          <DrawerTitle className="sr-only">{t("mobileNav.title")}</DrawerTitle>
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 pr-2.5 pl-4">
            <SegmentedControl<Place>
              size="sm"
              aria-label={t("mobileNav.place")}
              value={place}
              onValueChange={(next) => next && setPlace(next)}
            >
              <SegmentedControlItem value="library">{t("pages.components")}</SegmentedControlItem>
              <SegmentedControlItem value="docs">{t("header.docs")}</SegmentedControlItem>
            </SegmentedControl>
            <button type="button" className={BAR_ICON_BUTTON} onClick={() => setOpen(false)} aria-label={t("mobileNav.close")}>
              <X aria-hidden="true" />
            </button>
          </div>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: it hears the links inside it, and Enter on a link is a click too. */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: same. */}
          <div className="min-h-0 flex-1 px-7 pt-3" onClick={closeOnPick}>
            {place === "docs" ? <DocsList /> : <LibraryList />}
          </div>
          <div className="flex h-14 shrink-0 items-center gap-1 border-t border-border px-4 [&_button]:text-foreground">
            <ThemeToggle />
            <SoundToggle />
            <GithubLink className="ml-auto" />
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
