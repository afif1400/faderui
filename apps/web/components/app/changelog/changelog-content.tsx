"use client";

import { ChevronDown, Rss } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "use-intl";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { TEXT_LINK } from "@/components/app/docs/text-link";
import { PageTitle } from "@/components/app/page-title";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { CHANGELOG_FEED_PATH, changelogAnchor, changelogEntries, changelogItemLink } from "@/lib/changelog";
import type { ChangelogEntry, ChangelogItem } from "@/lib/changelog/types";
import { Link } from "@/lib/navigation";

const FILTERS = ["all", "new", "improved", "fixed"] as const;
type Filter = (typeof FILTERS)[number];

/** The feed links a release by its date. The one an address points at opens, and the others stay as they are. */
function useOpenLinked() {
  useEffect(() => {
    const open = () => {
      const changes = document.getElementById(window.location.hash.slice(1))?.querySelector("details");
      if (changes) changes.open = true;
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
}

/** Every release, newest first, with its changes folded under it. */
export function ChangelogContent() {
  const t = useTranslations("Docs.changelog");
  const [filter, setFilter] = useState<Filter>("all");
  useOpenLinked();
  const releases = changelogEntries
    .map((entry) => ({ ...entry, items: entry.items.filter((item) => filter === "all" || item.type === filter) }))
    .filter((entry) => entry.items.length);

  return (
    <>
      <PageTitle title={t("title")} line={t("line")} />
      <div className="mt-9 flex items-center justify-between gap-3">
        <SegmentedControl<Filter>
          aria-label={t("filterLabel")}
          value={filter}
          onValueChange={(next) => next && setFilter(next)}
        >
          {FILTERS.map((key) => (
            <SegmentedControlItem key={key} value={key}>
              {t(key)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <SiteTooltip content={t("rss")} side="bottom">
          <a
            href={CHANGELOG_FEED_PATH}
            aria-label={t("rss")}
            className="inline-grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground pointer-coarse:size-10"
          >
            <Rss aria-hidden="true" className="size-4" />
          </a>
        </SiteTooltip>
      </div>
      <ol className="mt-6 border-b border-border">
        {releases.map((release, index) => (
          <Release
            // Another filter starts from its own folds.
            key={`${filter} ${release.date}`}
            release={release}
            open={filter !== "all" || index === 0}
          />
        ))}
      </ol>
    </>
  );
}

function Release({ release, open }: { release: ChangelogEntry; open: boolean }) {
  const t = useTranslations("Docs.changelog");
  const format = useFormatter();
  const anchor = changelogAnchor(release.date);
  return (
    <li
      id={anchor}
      className="grid scroll-mt-16 grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1 border-t border-border py-7 md:grid-cols-[8.5rem_minmax(0,1fr)]"
    >
      <time dateTime={release.date} className="text-[15px] leading-7 text-ink-3 tabular-nums">
        {format.dateTime(new Date(`${release.date}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}
      </time>
      <div className="min-w-0">
        <h2 className="text-[19px] leading-7 font-medium tracking-[-0.012em] text-balance md:text-[21px]">
          <a href={`#${anchor}`} className="rounded-sm">
            {release.title}
          </a>
        </h2>
        {release.summary ? (
          <p className="mt-1.5 max-w-[42em] leading-relaxed text-pretty text-muted-foreground max-md:text-[15px]">
            {release.summary}
          </p>
        ) : null}
        <details open={open} className="group/changes mt-2.5">
          <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-sm text-[15px] font-medium pointer-coarse:h-10 [&::-webkit-details-marker]:hidden">
            {t("changes", { count: release.items.length })}
            <ChevronDown aria-hidden="true" className="size-4 text-ink-3 group-open/changes:rotate-180" />
          </summary>
          <ul className="mt-2.5 max-w-[44em] space-y-3.5">
            {release.items.map((item) => (
              <Change key={item.text} item={item} />
            ))}
          </ul>
        </details>
      </div>
    </li>
  );
}

function Change({ item }: { item: ChangelogItem }) {
  const t = useTranslations("Docs.changelog");
  const link = changelogItemLink(item);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-x-4 text-[15px] leading-relaxed sm:grid-cols-[5rem_minmax(0,1fr)]">
      <span className="text-ink-3">{t(item.type)}</span>
      <p className="text-pretty text-muted-foreground">
        {item.text}{" "}
        {link ? (
          <Link href={link.href} className={TEXT_LINK}>
            {link.label ?? t("learnMore")}
          </Link>
        ) : null}
      </p>
    </li>
  );
}
