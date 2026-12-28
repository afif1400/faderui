"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { GithubIcon } from "@/components/app/icons";
import { GITHUB_STARS_PATH } from "@/lib/github";
import { cn } from "@/lib/utils";

function formatStarCount(count: number) {
  if (count < 1000) return String(count);
  return `${Math.round(count / 100) / 10}k`;
}

/** The repository, as an icon in the top bar and the phone menu. Its name says how many stars it has. */
export function GithubLink({ className }: { className?: string }) {
  const t = useTranslations("Chrome.header");
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    // A static file from the build, so a page view never runs the Worker.
    fetch(GITHUB_STARS_PATH, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const { count } = await response.json();
        if (Number.isSafeInteger(count) && count >= 0) setStars(count);
      })
      .catch(() => { /* The link works without the count. */ });
    return () => controller.abort();
  }, []);
  return (
    <a
      href="https://github.com/afif1400/faderui"
      target="_blank"
      rel="noreferrer noopener"
      aria-label={stars === null ? t("starOnGithub") : t("starOnGithubCount", { count: formatStarCount(stars) })}
      className={cn(BAR_ICON_BUTTON, "text-foreground [&_svg]:size-5.5", className)}
    >
      <GithubIcon />
    </a>
  );
}
