"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { BrandMark } from "@/components/app/chrome/brand-mark";
import { HeaderNav } from "@/components/app/chrome/header-nav";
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

/**
 * The top bar on every page: wordmark and primary navigation links on the left,
 * search, theme, sound, and GitHub on the right.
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
  const formattedStarCount =
    typeof githubStarCount === "number"
      ? formatStarCount(githubStarCount)
      : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="site-wrap flex h-14 items-center justify-between gap-2 md:h-16 md:gap-6">
        <div className="flex min-w-0 items-center gap-1 xl:gap-7">
          <MobileNav />
          <Link
            href="/"
            aria-label={t("home")}
            className="shrink-0 rounded-md text-[17px] text-foreground md:text-[18px]"
          >
            <BrandMark />
          </Link>
          <HeaderNav pathname={pathname} className="hidden xl:flex" />
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 md:gap-2">
          <SiteSearch />
          <ThemeToggle />
          <SoundToggle />
          <a
            href="https://github.com/afif1400/faderui"
            target="_blank"
            rel="noreferrer noopener"
            className={cn(
              "hidden h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground md:inline-flex",
              // A circle until the star count loads, then a pill whose count clears the curve.
              formattedStarCount ? "pr-4 pl-3" : "w-9",
            )}
            aria-label={
              formattedStarCount
                ? t("starOnGithubCount", { count: formattedStarCount })
                : t("starOnGithub")
            }
          >
            <GithubIcon className="size-[18px]" />
            {formattedStarCount ? <span className="tabular-nums">{formattedStarCount}</span> : null}
          </a>
        </div>
      </div>
    </header>
  );
}
