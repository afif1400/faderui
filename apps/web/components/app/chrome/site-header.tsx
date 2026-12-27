"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { BrandMark } from "@/components/app/chrome/brand-mark";
import { HeaderNav, HomeNav } from "@/components/app/chrome/header-nav";
import { MobileNav } from "@/components/app/chrome/mobile-nav";
import { SiteSearch } from "@/components/app/chrome/site-search";
import { SoundToggle } from "@/components/app/chrome/sound-toggle";
import { ThemeToggle } from "@/components/app/chrome/theme-toggle";
import { GithubIcon } from "@/components/app/icons";
import { GITHUB_STARS_PATH } from "@/lib/github";
import { Link, usePathname } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function formatStarCount(count: number) {
  if (count >= 1000) {
    const val = Math.round(count / 100) / 10;
    return `${val}k`;
  }
  return String(count);
}

function onScroll(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
}

function useScrolled() {
  return useSyncExternalStore(onScroll, () => window.scrollY > 0, () => false);
}

/**
 * The top bar on every page: wordmark and primary navigation links on the left,
 * search, theme, sound, and GitHub on the right. The home page has a shorter one,
 * without a line until the page scrolls: its first screen sets theme and sound.
 */
export function SiteHeader() {
  const t = useTranslations("Chrome.header");
  const [githubStarCount, setGithubStarCount] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    // A static file from the build, so a page view never runs the Worker.
    fetch(GITHUB_STARS_PATH, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (Number.isSafeInteger(data.count) && data.count >= 0) {
          setGithubStarCount(data.count);
        }
      })
      .catch(() => { /* The GitHub link remains usable when the count is unavailable. */ });
    return () => controller.abort();
  }, []);
  const pathname = usePathname();
  const home = pathname === "/";
  const scrolled = useScrolled();
  const formattedStarCount =
    typeof githubStarCount === "number"
      ? formatStarCount(githubStarCount)
      : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl backdrop-saturate-150 transition-[border-color] duration-200",
        home && !scrolled && "border-transparent",
      )}
    >
      <div className="site-wrap flex h-14 items-center justify-between gap-2 md:h-16 md:gap-6">
        <div className="flex min-w-0 items-center gap-1 xl:gap-7">
          {home ? null : <MobileNav className="xl:hidden" />}
          <Link
            href="/"
            aria-label={t("home")}
            className={cn(
              "shrink-0 rounded-md text-foreground",
              home ? "text-[21px] md:text-[23px]" : "text-[17px] md:text-[18px]",
            )}
          >
            <BrandMark />
          </Link>
          {home ? null : <HeaderNav pathname={pathname} className="hidden xl:flex" />}
        </div>

        <div className={cn("flex shrink-0 items-center justify-end", home ? "gap-0.5" : "gap-1.5 md:gap-2")}>
          {home ? <HomeNav /> : null}
          <SiteSearch compact={home} className={home ? "text-foreground" : undefined} />
          {home ? null : (
            <>
              <ThemeToggle />
              <SoundToggle />
            </>
          )}
          <a
            href="https://github.com/afif1400/faderui"
            target="_blank"
            rel="noreferrer noopener"
            className={cn(
              "hidden h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground md:inline-flex",
              // A circle until the star count loads, then a pill whose count clears the curve.
              formattedStarCount && !home ? "pr-4 pl-3" : "w-9",
              home && "-mr-2 text-foreground",
            )}
            aria-label={
              formattedStarCount
                ? t("starOnGithubCount", { count: formattedStarCount })
                : t("starOnGithub")
            }
          >
            <GithubIcon className={home ? "size-5.5" : "size-[18px]"} />
            {formattedStarCount && !home ? <span className="tabular-nums">{formattedStarCount}</span> : null}
          </a>
          {home ? <MobileNav side="right" className="md:hidden" /> : null}
        </div>
      </div>
    </header>
  );
}
