"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { BrandMark } from "@/components/app/chrome/brand-mark";
import { GithubLink } from "@/components/app/chrome/github-link";
import { HeaderNav } from "@/components/app/chrome/header-nav";
import { MobileNav } from "@/components/app/chrome/mobile-nav";
import { SiteSearch } from "@/components/app/chrome/site-search";
import { SoundToggle } from "@/components/app/chrome/sound-toggle";
import { ThemeToggle } from "@/components/app/chrome/theme-toggle";
import { Link, usePathname } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function onScroll(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
}

function useScrolled() {
  return useSyncExternalStore(onScroll, () => window.scrollY > 0, () => false);
}

/**
 * The top bar, the same on every page: the wordmark, the two places of the
 * site, search, theme, sound and GitHub. It gets its line once the page moves
 * under it. The home page's first screen goes up to the top of the window, so
 * there the bar is clear until then.
 */
export function SiteHeader() {
  const t = useTranslations("Chrome.header");
  const pathname = usePathname();
  const scrolled = useScrolled();

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color] duration-200",
        pathname === "/" && !scrolled ? "bg-transparent" : "bg-background/80 backdrop-blur-xl backdrop-saturate-150",
        scrolled ? "border-border/70" : "border-transparent",
      )}
    >
      <div className="site-wrap flex h-14 items-center justify-between gap-2 md:h-16 md:gap-6">
        <Link
          href="/"
          aria-label={t("home")}
          className="shrink-0 rounded-md text-[21px] text-foreground md:text-[23px]"
        >
          <BrandMark />
        </Link>
        <div className="flex shrink-0 items-center justify-end gap-0.5 [&_button]:text-foreground">
          <HeaderNav pathname={pathname} />
          <SiteSearch />
          <span className="hidden items-center gap-0.5 md:flex">
            <ThemeToggle />
            <SoundToggle />
          </span>
          <GithubLink className="-mr-2 max-lg:mr-0 max-md:hidden" />
          <MobileNav className="lg:hidden" />
        </div>
      </div>
    </header>
  );
}
