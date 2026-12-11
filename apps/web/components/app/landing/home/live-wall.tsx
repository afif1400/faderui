"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { categoryPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { registry } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { DeskFader } from "./desk-fader";
import { TileFrame } from "./live-tile";
import { WRAP } from "./section-heading";
import { WALL_FILTERS, type WallFilter, wallTiles } from "./wall-picks";

/** The category filter built on Fader UI's v1 `SegmentedControl`. */
function WallFilterControl({
  value,
  onChange,
}: {
  value: WallFilter;
  onChange: (value: WallFilter) => void;
}) {
  const t = useTranslations("Landing.wall");
  return (
    <div className="max-w-full overflow-x-auto">
      <SegmentedControl
        aria-label={t("filterLabel")}
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next as WallFilter);
        }}
      >
        {WALL_FILTERS.map((filter) => (
          <SegmentedControlItem key={filter} value={filter}>
            {t(`filters.${filter}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}

/**
 * The home showcase: a clean desk bar with the Speed fader and category
 * switcher above a spacious 2-column grid of full-scale interactive cards,
 * followed by direct links to all three v1 sections.
 */
export function LiveWall({ className }: { className?: string }) {
  const t = useTranslations("Landing.wall");
  const [filter, setFilter] = useState<WallFilter>("all");
  const tiles = wallTiles(registry, filter);
  const category = filter === "all" ? null : registry.find((entry) => entry.slug === filter);

  return (
    <section
      id="wall"
      aria-labelledby="wall-heading"
      className={cn(WRAP, "scroll-mt-20", className)}
    >
      <h2 id="wall-heading" className="sr-only">
        {t("title")}
      </h2>

      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-2xl border border-border bg-card px-4 py-3 sm:px-5 sm:py-3.5">
        <DeskFader />
        <WallFilterControl value={filter} onChange={setFilter} />
      </div>

      <TileFrame tiles={tiles} layout="wall" className="mt-5" />

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 text-sm">
        <p className="max-w-[46em] text-ink-3">{t("body")}</p>
        <Link
          href={category ? categoryPath(category.slug) : "/components"}
          className="inline-flex items-center gap-1.5 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {category
            ? t("seeCategory", { name: category.name, count: category.components.length })
            : t("seeAll")}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {registry.map((section) => (
          <Link
            key={section.slug}
            href={categoryPath(section.slug)}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 transition-[border-color,background-color] duration-150 hover:border-border-strong hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{section.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {section.components.length} installable items
              </p>
            </div>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
