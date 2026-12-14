"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { TileFrame } from "@/components/app/landing/home/live-tile";
import { categoryTiles } from "@/components/app/landing/home/wall-picks";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import type { ComponentEntry } from "@/lib/registry";

type ComponentFamily = "all" | "ai" | "overlays" | "forms" | "layout";

const AI_SLUGS = new Set([
  "ai-prompt-input",
  "artifact-split-view",
  "reasoning-trace",
  "streaming-text",
  "tool-call-card",
]);

const OVERLAY_SLUGS = new Set([
  "alert-dialog",
  "command",
  "dialog",
  "drawer",
  "hover-card",
  "menu",
  "menubar",
  "navigation-menu",
  "notification-stack",
  "popover",
  "toast",
  "tooltip",
  "trigger-menu",
]);

const LAYOUT_SLUGS = new Set([
  "accordion",
  "avatar",
  "carousel",
  "collapsible",
  "data-table",
  "floating-dock",
  "image-cropper",
  "meter",
  "pagination",
  "progress",
  "resizable",
  "scroll-area",
  "separator",
  "sortable-list",
  "stepper",
  "tabs",
  "timeline",
  "toolbar",
  "tree",
  "waterfall",
]);

function familyOf(slug: string): Exclude<ComponentFamily, "all"> {
  if (AI_SLUGS.has(slug)) return "ai";
  if (OVERLAY_SLUGS.has(slug)) return "overlays";
  if (LAYOUT_SLUGS.has(slug)) return "layout";
  return "forms";
}

const FAMILIES: readonly ComponentFamily[] = ["all", "ai", "overlays", "forms", "layout"];

/**
 * Filterable catalog grid for `/components` and `/micro-interactions`.
 * On `/components`, exposes family tabs and instant search; on `/micro-interactions`,
 * renders the clean flush hairline gallery directly.
 */
export function CategoryCatalog({
  slug,
  components,
}: {
  slug: string;
  components: ComponentEntry[];
}) {
  const t = useTranslations("Docs.category.components");
  const [family, setFamily] = useState<ComponentFamily>("all");
  const [query, setQuery] = useState("");
  const showComponentFilters = slug === "components";

  const counts = useMemo(() => {
    const out: Record<ComponentFamily, number> = {
      all: components.length,
      ai: 0,
      overlays: 0,
      forms: 0,
      layout: 0,
    };
    for (const item of components) {
      out[familyOf(item.slug)] += 1;
    }
    return out;
  }, [components]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return components.filter((item) => {
      if (showComponentFilters && family !== "all" && familyOf(item.slug) !== family) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [components, family, query, showComponentFilters]);

  const tiles = useMemo(() => categoryTiles(slug, filtered), [slug, filtered]);

  return (
    <div className="mt-8">
      {showComponentFilters ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto scrollbar-hide [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:[mask-image:none]">
            <SegmentedControl
              aria-label={t("filterLabel")}
              value={family}
              onValueChange={(next) => {
                if (next) setFamily(next as ComponentFamily);
              }}
            >
              {FAMILIES.map((item) => (
                <SegmentedControlItem key={item} value={item}>
                  <span>{t(`filters.${item}`)}</span>
                  <span className="ml-1.5 hidden font-mono text-[11px] text-ink-3 tabular-nums sm:inline">
                    {counts[item]}
                  </span>
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-3"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-9 w-full rounded-full border border-border bg-card pr-8 pl-8.5 text-sm text-foreground placeholder:text-ink-3 outline-none transition-colors focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("clearFilter")}
                className="absolute top-1/2 right-2 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tiles.length ? (
        <TileFrame tiles={tiles} roomy />
      ) : (
        <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center text-sm text-muted-foreground">
          {t("empty")}
        </div>
      )}
    </div>
  );
}
