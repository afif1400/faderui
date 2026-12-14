"use client";

import { ArrowUpRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Button } from "@/components/ui/button";
import { Calendar, type CalendarValue } from "@/components/ui/calendar";
import {
  NotificationStack,
  type NotificationStackItem,
} from "@/components/ui/notification-stack";
import { ReasoningTrace, type ReasoningStep } from "@/components/ui/reasoning-trace";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { ToolCallCard, ToolCallGroup } from "@/components/ui/tool-call-card";
import {
  visibleWaterfallRows,
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  type WaterfallData,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
} from "@/components/ui/waterfall";
import { categoryPath, componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findCategory, INSTALLABLE_COUNT, registry } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { TileFrame } from "./live-tile";
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";
import { useHydrated } from "./use-reduced-motion";
import { WALL_FILTERS, type WallFilter, wallTiles } from "./wall-picks";

const CATEGORY_COUNTS: Record<Exclude<WallFilter, "all">, number> = {
  components: findCategory("components")?.components.length ?? 66,
  "micro-interactions": findCategory("micro-interactions")?.components.length ?? 20,
  sounds: findCategory("sounds")?.components.length ?? 28,
};

const ALL_OVERLAY_SLUGS = new Set([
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

const ALL_LAYOUT_SLUGS = new Set([
  "accordion",
  "artifact-split-view",
  "avatar",
  "carousel",
  "collapsible",
  "data-table",
  "floating-dock",
  "image-cropper",
  "meter",
  "pagination",
  "progress",
  "reasoning-trace",
  "resizable",
  "scroll-area",
  "separator",
  "sortable-list",
  "stepper",
  "streaming-text",
  "tabs",
  "timeline",
  "tool-call-card",
  "toolbar",
  "tree",
  "waterfall",
]);

const COMPONENT_ITEMS = findCategory("components")?.components ?? [];
const OVERLAY_COUNT = COMPONENT_ITEMS.filter((item) => ALL_OVERLAY_SLUGS.has(item.slug)).length;
const LAYOUT_COUNT = COMPONENT_ITEMS.filter((item) => ALL_LAYOUT_SLUGS.has(item.slug)).length;
const FORM_COUNT = COMPONENT_ITEMS.length - OVERLAY_COUNT - LAYOUT_COUNT;

type FamilyRow = {
  id: "overlays" | "forms" | "layout" | "micro";
  category: "components" | "micro-interactions";
  count: number;
  featured: string[];
};

const FAMILY_ROWS: readonly FamilyRow[] = [
  {
    id: "overlays",
    category: "components",
    count: OVERLAY_COUNT,
    featured: ["dialog", "command", "drawer", "popover", "menu", "tooltip", "toast"],
  },
  {
    id: "forms",
    category: "components",
    count: FORM_COUNT,
    featured: ["slider", "switch", "date-picker", "combobox", "color-picker", "otp-input", "select"],
  },
  {
    id: "layout",
    category: "components",
    count: LAYOUT_COUNT,
    featured: ["tabs", "accordion", "resizable", "tree", "waterfall", "data-table", "floating-dock"],
  },
  {
    id: "micro",
    category: "micro-interactions",
    count: CATEGORY_COUNTS["micro-interactions"],
    featured: [
      "hold-to-confirm",
      "rolling-counter",
      "scrub-number",
      "audio-meter",
      "shortcut-recorder",
      "spotlight-card",
    ],
  },
];

function resolveFamilyItems(category: string, slugs: string[]) {
  const entries = findCategory(category)?.components ?? [];
  return slugs.flatMap((slug) => {
    const found = entries.find((item) => item.slug === slug);
    return found ? [{ slug: found.slug, name: found.name, href: componentPath(category, found.slug) }] : [];
  });
}

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatRangeMeta(
  value: CalendarValue,
  formatDays: (count: number) => string,
  fallback: string,
) {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const [startIso, endIso] = value;
  if (!startIso) return fallback;
  const startDate = new Date(`${startIso}T00:00:00Z`);
  if (!endIso) return SHORT_DATE_FMT.format(startDate);
  const endDate = new Date(`${endIso}T00:00:00Z`);
  const diffDays = Math.max(
    1,
    Math.round(Math.abs(endDate.getTime() - startDate.getTime()) / 86_400_000) + 1,
  );
  const sameMonth =
    startDate.getUTCFullYear() === endDate.getUTCFullYear() &&
    startDate.getUTCMonth() === endDate.getUTCMonth();
  const rangeLabel = sameMonth
    ? `${SHORT_DATE_FMT.format(startDate)}–${endDate.getUTCDate()}`
    : `${SHORT_DATE_FMT.format(startDate)} – ${SHORT_DATE_FMT.format(endDate)}`;
  return `${rangeLabel} · ${formatDays(diffDays)}`;
}

const TRACE_ITEMS: WaterfallData = [
  {
    value: "render",
    label: "GET /studio",
    start: 0,
    duration: 860,
    children: [
      { value: "auth", label: "session.verify", start: 18, duration: 92 },
      {
        value: "bundle",
        label: "assets.load",
        start: 120,
        duration: 420,
        children: [
          { value: "tokens", label: "theme.css", start: 132, duration: 110 },
          { value: "script", label: "studio.js", start: 210, duration: 310 },
        ],
      },
      { value: "hydrate", label: "react.hydrate", start: 550, duration: 290 },
    ],
  },
];

const TRACE_BAR_DEPTH: Record<string, string> = {
  render: "",
  auth: "[&>span>span]:opacity-65",
  bundle: "[&>span>span]:opacity-80",
  tokens: "[&>span>span]:opacity-45",
  script: "[&>span>span]:opacity-60",
  hydrate: "[&>span>span]:opacity-85",
};

const TRACE_FORMAT = {
  style: "unit",
  unit: "millisecond",
  unitDisplay: "narrow",
} as const;

function WaterfallAtlasCard() {
  const t = useTranslations("Landing.wall.showcase.waterfall");
  const hydrated = useHydrated();
  const [expanded, setExpanded] = useState<string[]>(["render", "bundle"]);
  const [range, setRange] = useState<[number, number]>([0, 900]);
  const rows = visibleWaterfallRows(TRACE_ITEMS, expanded);

  const presets: readonly { key: "full" | "firstHalf" | "secondHalf"; range: [number, number] }[] = [
    { key: "full", range: [0, 900] },
    { key: "firstHalf", range: [0, 500] },
    { key: "secondHalf", range: [400, 900] },
  ];

  const activePreset =
    presets.find((preset) => preset.range[0] === range[0] && preset.range[1] === range[1])?.key ??
    "full";
  const windowMs = range[1] - range[0];

  return (
    <article className="fader-chassis group/card flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
          <span className="inline-flex h-6 items-center rounded-md border border-border bg-background/90 px-2">
            {hydrated ? (
              <RollingCounter
                value={windowMs}
                suffix=" ms"
                size="sm"
                className="font-mono text-xs font-medium text-foreground"
              />
            ) : (
              <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                {windowMs} ms
              </span>
            )}
          </span>
        </div>

        <SegmentedControl
          size="sm"
          sound
          aria-label={t("rangeLabel")}
          value={activePreset}
          onValueChange={(next) => {
            const matched = presets.find((preset) => preset.key === next);
            if (matched) setRange(matched.range);
          }}
          className="rounded-lg p-0.5"
        >
          {presets.map((preset) => (
            <SegmentedControlItem
              key={preset.key}
              value={preset.key}
              className="h-6.5 px-2 font-mono text-[11px] tabular-nums"
            >
              {t(preset.key)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="fader-well flex-1 overflow-x-auto rounded-xl">
          <Waterfall
            aria-label={t("traceLabel")}
            items={TRACE_ITEMS}
            columns={3}
            range={range}
            expanded={expanded}
            onExpandedChange={setExpanded}
            format={TRACE_FORMAT}
            sound
            className="min-w-[23.5rem] flex-1 rounded-none border-0 bg-transparent shadow-none sm:min-w-[28rem]"
          >
            <WaterfallHeaderRow className="bg-card/55">
              <WaterfallColumnHeader>{t("spanCol")}</WaterfallColumnHeader>
              <WaterfallColumnHeader>{t("durationCol")}</WaterfallColumnHeader>
              <WaterfallColumnHeader aria-label={t("timelineCol")}>
                <WaterfallAxis maxTicks={4} />
                <WaterfallMark time={550}>FCP</WaterfallMark>
              </WaterfallColumnHeader>
            </WaterfallHeaderRow>

            {rows.map(({ item }) => (
              <WaterfallRow key={item.value} value={item.value}>
                <WaterfallRowHeader>
                  {item.children?.length ? <WaterfallIndicator /> : null}
                  <span className="truncate">{item.label}</span>
                </WaterfallRowHeader>
                <WaterfallCell>{item.duration} ms</WaterfallCell>
                <WaterfallBar tone="accent" className={TRACE_BAR_DEPTH[item.value] ?? ""} />
              </WaterfallRow>
            ))}
          </Waterfall>
        </div>
      </div>

      <Link
        href="/components/waterfall"
        className="flex items-center justify-between gap-3 border-t border-border/75 bg-[var(--home-chassis-bar)] px-5 py-3 text-xs transition-colors hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors group-hover/card:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function CalendarAtlasCard() {
  const t = useTranslations("Landing.wall.showcase.calendar");
  const [range, setRange] = useState<CalendarValue>(["2026-10-12", "2026-10-18"]);
  const rangeSummary = formatRangeMeta(
    range,
    (count) => t("days", { count }),
    t("selectHint"),
  );

  return (
    <article className="fader-chassis group/card flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-5">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5">
        <span className="shrink-0 text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
        <span className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
          {rangeSummary}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center p-3.5 sm:p-4">
        <div className="fader-well flex w-full items-center justify-center rounded-xl px-2 py-3 sm:px-3">
          <Calendar
            mode="range"
            value={range}
            onValueChange={setRange}
            defaultMonth="2026-10"
            today="2026-10-16"
            sound
            className="border-0 bg-transparent p-0 shadow-none"
          />
        </div>
      </div>

      <Link
        href="/components/calendar"
        className="flex items-center justify-between gap-3 border-t border-border/75 bg-[var(--home-chassis-bar)] px-5 py-3 text-xs transition-colors hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors group-hover/card:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function NotificationAtlasCard() {
  const t = useTranslations("Landing.wall.showcase.notifications");
  const tHero = useTranslations("Landing.hero.stage.tactile");

  const initialItems: NotificationStackItem[] = [
    {
      id: "reg",
      title: tHero("notif1Title"),
      description: tHero("notif1Desc", { count: INSTALLABLE_COUNT }),
      timestamp: tHero("notif1Time"),
      tone: "highlight",
    },
    {
      id: "agent",
      title: tHero("notif2Title"),
      description: tHero("notif2Desc"),
      timestamp: tHero("notif2Time"),
      tone: "default",
    },
    {
      id: "audio",
      title: tHero("notif3Title"),
      description: tHero("notif3Desc"),
      timestamp: tHero("notif3Time"),
      tone: "muted",
    },
  ];
  const [items, setItems] = useState<NotificationStackItem[]>(initialItems);

  return (
    <article className="fader-chassis group/card flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-5">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5">
        <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
        {items.length < initialItems.length ? (
          <Button
            variant="outline"
            size="sm"
            sound
            onClick={() => setItems(initialItems)}
            className="h-7 gap-1 bg-background/80 px-2 text-[11px]"
          >
            <RotateCcw aria-hidden="true" className="size-3" />
            <span>{t("restore")}</span>
          </Button>
        ) : (
          <span className="font-mono text-[11px] text-muted-foreground">UI SDK</span>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center p-3.5 sm:p-4">
        <div className="fader-well flex w-full flex-col justify-center rounded-xl p-3 sm:p-4">
          <NotificationStack
            notifications={items}
            onDismiss={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
            onClearAll={() => setItems([])}
            sound
            className="max-w-none border-0 bg-transparent p-0 shadow-none"
          />
        </div>
      </div>

      <Link
        href="/components/notification-stack"
        className="flex items-center justify-between gap-3 border-t border-border/75 bg-[var(--home-chassis-bar)] px-5 py-3 text-xs transition-colors hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors group-hover/card:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function AiTraceAtlasCard() {
  const t = useTranslations("Landing.wall.showcase.aiTrace");
  const tHero = useTranslations("Landing.hero.stage.ai");

  const steps: ReasoningStep[] = [
    {
      id: "catalog",
      title: tHero("step1Title"),
      detail: tHero("step1Detail"),
      status: "done",
      durationMs: 140,
    },
    {
      id: "tokens",
      title: tHero("step2Title"),
      detail: tHero("step2Detail"),
      status: "done",
      durationMs: 85,
    },
  ];

  return (
    <article className="fader-chassis group/card flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-7">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5">
        <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
        <span className="font-mono text-[11px] text-muted-foreground">MCP · Collapsible</span>
      </div>

      <div className="flex flex-1 flex-col justify-center p-3.5 sm:p-4">
        <div className="fader-well flex flex-col gap-3 rounded-xl p-4 sm:p-5">
          <ReasoningTrace
            variant="ghost"
            status="done"
            summary={tHero("reasoningSummary")}
            steps={steps}
            sound
          />

          <ToolCallGroup className="bg-card/85 shadow-none">
            <ToolCallCard
              toolName="search_components"
              summary={tHero("tool1Summary")}
              status="success"
              durationMs={34}
              defaultOpen
              defaultTab="result"
              sound
              args={{ query: "slider switch" }}
              result={{ matches: ["slider", "switch"], verified: true }}
            />
            <ToolCallCard
              toolName="get_component_docs"
              summary="slider"
              status="success"
              durationMs={18}
              sound
              args={{ slug: "slider" }}
              result={{ primitive: "@ui-sdk/react/slider", actions: ["setValue", "increment", "decrement"] }}
            />
          </ToolCallGroup>
        </div>
      </div>

      <Link
        href="/components/tool-call-card"
        className="flex items-center justify-between gap-3 border-t border-border/75 bg-[var(--home-chassis-bar)] px-5 py-3 text-xs transition-colors hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors group-hover/card:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function EditorialDirectoryStrip() {
  const t = useTranslations("Landing.families");
  return (
    <div className="mt-10 grid grid-cols-1 gap-8 border-t border-border/80 pt-8 sm:grid-cols-2 lg:grid-cols-4">
      {FAMILY_ROWS.map((family) => {
        const items = resolveFamilyItems(family.category, family.featured);
        const remaining = Math.max(0, family.count - items.length);
        return (
          <div key={family.id} className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-sans text-[14.5px] font-semibold tracking-[-0.02em] text-foreground">
                {t(`${family.id}.title`)}
              </h3>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {family.count}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
              {t(`${family.id}.description`)}
            </p>
            <ul className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px]">
              {items.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="text-foreground/85 underline decoration-border-strong/70 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
              {remaining > 0 ? (
                <li>
                  <Link
                    href={categoryPath(family.category)}
                    className="inline-flex items-center gap-0.5 font-mono text-[11.5px] text-[var(--home-accent-ink)] transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>{t("more", { count: remaining })}</span>
                    <ArrowUpRight aria-hidden="true" className="size-3" />
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Section 4: asymmetric live Component Atlas with switchable category previews
 * (`Featured`, `Components`, `Interactions`, `Sounds`) and an editorial 4-column
 * catalog index beneath.
 */
export function ComponentAtlas() {
  const t = useTranslations("Landing.families");
  const tWall = useTranslations("Landing.wall");
  const [filter, setFilter] = useState<WallFilter>("all");

  const filteredTiles = filter === "all" ? [] : wallTiles(registry, filter);
  const totalInCategory =
    filter === "all"
      ? INSTALLABLE_COUNT
      : (registry.find((category) => category.slug === filter)?.components.length ??
        filteredTiles.length);

  return (
    <section
      aria-labelledby="atlas-heading"
      className={cn(WRAP, SECTION_GAP, "scroll-mt-20")}
    >
      <SectionHeading
        id="atlas-heading"
        eyebrow={t("eyebrow")}
        title={t("title", { count: INSTALLABLE_COUNT })}
        action={
          <div className="flex max-w-full flex-wrap items-center gap-2.5">
            <div className="max-w-full overflow-x-auto">
              <SegmentedControl
                size="sm"
                sound
                aria-label={tWall("filterLabel")}
                value={filter}
                onValueChange={(next) => {
                  if (next) setFilter(next as WallFilter);
                }}
                className="rounded-lg p-0.5"
              >
                {WALL_FILTERS.map((item) => (
                  <SegmentedControlItem
                    key={item}
                    value={item}
                    className="h-7 px-2.5 text-xs"
                  >
                    <span>{tWall(`filters.${item}`)}</span>
                    {item !== "all" ? (
                      <span className="ml-1.5 hidden font-mono text-[10.5px] text-muted-foreground tabular-nums sm:inline">
                        {CATEGORY_COUNTS[item]}
                      </span>
                    ) : null}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>

            <Link
              href="/components"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>{t("browseAll")}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        }
      >
        {t("body", { count: INSTALLABLE_COUNT })}
      </SectionHeading>

      {filter === "all" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <WaterfallAtlasCard />
          <CalendarAtlasCard />
          <NotificationAtlasCard />
          <AiTraceAtlasCard />
        </div>
      ) : (
        <div className="fader-chassis overflow-hidden rounded-[22px]">
          <TileFrame
            tiles={filteredTiles}
            layout="wall"
            compact={filter === "sounds"}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-[var(--home-chassis-bar)] px-5 py-3.5">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {tWall("footer.showing", { shown: filteredTiles.length, total: totalInCategory })}
            </span>
            <Link
              href={categoryPath(filter)}
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>
                {filter === "components"
                  ? tWall("footer.browseComponents", { count: totalInCategory })
                  : filter === "micro-interactions"
                    ? tWall("footer.browseMicro", { count: totalInCategory })
                    : tWall("footer.browseSounds", { count: totalInCategory })}
              </span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>
      )}

      <EditorialDirectoryStrip />
    </section>
  );
}
