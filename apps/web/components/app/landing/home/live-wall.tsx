"use client";

import { ArrowUpRight } from "lucide-react";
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
 * Unified Swiss hairline exhibition frame: machined Speed fader rail across the
 * top, flush 12-column live component cells in the middle, and a single-row
 * index strip to all three catalogs along the bottom.
 */
export function LiveWall({ className }: { className?: string }) {
  const t = useTranslations("Landing.wall");
  const [filter, setFilter] = useState<WallFilter>("all");
  const tiles = wallTiles(registry, filter);

  return (
    <section
      id="wall"
      aria-labelledby="wall-heading"
      className={cn(WRAP, "scroll-mt-20", className)}
    >
      <h2 id="wall-heading" className="sr-only">
        {t("title")}
      </h2>

      <div className="overflow-hidden rounded-2xl border border-border bg-border">
        {/* Top hardware Speed rail */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-card/70 px-5 py-3 sm:px-6">
          <DeskFader />
          <span aria-hidden="true" className="hidden h-5 w-px bg-border lg:block" />
          <WallFilterControl value={filter} onChange={setFilter} />
        </div>

        {/* Flush hairline live exhibition grid */}
        <TileFrame tiles={tiles} layout="wall" className="border-t border-border" />

        {/* Single-row minimal catalog & Theme Studio index */}
        <div className="grid grid-cols-2 gap-px border-t border-border bg-border lg:grid-cols-4">
          {registry.map((section) => (
            <Link
              key={section.slug}
              href={categoryPath(section.slug)}
              className="group flex items-baseline justify-between gap-3 bg-card/70 px-5 py-3.5 transition-colors duration-150 hover:bg-card focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-6"
            >
              <span className="truncate text-sm font-medium text-foreground">{section.name}</span>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums transition-colors group-hover:text-foreground">
                {section.components.length}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </Link>
          ))}
          <Link
            href="/themes"
            className="group flex items-baseline justify-between gap-3 bg-card/70 px-5 py-3.5 transition-colors duration-150 hover:bg-card focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-6"
          >
            <span className="truncate text-sm font-medium text-foreground">{t("themesLink")}</span>
            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors group-hover:text-foreground">
              CSS
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
