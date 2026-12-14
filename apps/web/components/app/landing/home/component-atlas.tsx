"use client";

import { ArrowUpRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Calendar, type CalendarValue } from "@/components/ui/calendar";
import {
  NotificationStack,
  type NotificationStackItem,
} from "@/components/ui/notification-stack";
import { ReasoningTrace, type ReasoningStep } from "@/components/ui/reasoning-trace";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@/components/ui/resizable";
import { SortableList, type SortableListItemData } from "@/components/ui/sortable-list";
import { ToolCallCard } from "@/components/ui/tool-call-card";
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
import { findCategory, INSTALLABLE_COUNT } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";
import { useHydrated } from "./use-reduced-motion";

const MICRO_COUNT = findCategory("micro-interactions")?.components.length ?? 20;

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
    count: MICRO_COUNT,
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
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5 py-2 sm:h-12 sm:py-0">
        <div className="flex items-center gap-2.5">
          <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
          <span className="inline-flex h-6 items-center rounded-full border border-border bg-background/90 px-2.5">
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

        <fieldset
          aria-label={t("rangeLabel")}
          className="inline-flex h-8 shrink-0 items-center rounded-full border border-border bg-surface-2 p-px"
        >
          {presets.map((preset) => {
            const selected = activePreset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={selected}
                onClick={() => setRange(preset.range)}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center justify-center rounded-full px-3 font-mono text-xs tabular-nums transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  selected
                    ? "bg-card font-medium text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(preset.key)}
              </button>
            );
          })}
        </fieldset>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="fader-well flex-1 overflow-x-auto rounded-2xl p-3 sm:p-4">
          <Waterfall
            aria-label={t("traceLabel")}
            items={TRACE_ITEMS}
            columns={3}
            range={range}
            expanded={expanded}
            onExpandedChange={setExpanded}
            format={TRACE_FORMAT}
            sound
            className="flex-1 border-0 bg-transparent shadow-none sm:min-w-[28rem]"
          >
            {/* Below `sm` the Duration column is dropped so the timeline fits the well without sideways scrolling. */}
            <WaterfallHeaderRow className="bg-card/55 max-sm:[grid-template-columns:8.5rem_minmax(0,1fr)]">
              <WaterfallColumnHeader>{t("spanCol")}</WaterfallColumnHeader>
              <WaterfallColumnHeader className="max-sm:hidden">
                {t("durationCol")}
              </WaterfallColumnHeader>
              <WaterfallColumnHeader aria-label={t("timelineCol")}>
                <WaterfallAxis maxTicks={4} className="max-sm:[&>*:nth-child(even)]:hidden" />
                <WaterfallMark time={550}>FCP</WaterfallMark>
              </WaterfallColumnHeader>
            </WaterfallHeaderRow>

            {rows.map(({ item }) => (
              <WaterfallRow key={item.value} value={item.value} className="max-sm:[grid-template-columns:8.5rem_minmax(0,1fr)]">
                <WaterfallRowHeader>
                  {item.children?.length ? <WaterfallIndicator /> : null}
                  <span className="truncate">{item.label}</span>
                </WaterfallRowHeader>
                <WaterfallCell className="max-sm:hidden">{item.duration} ms</WaterfallCell>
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
        <div className="fader-well flex w-full items-center justify-center rounded-2xl p-3 sm:p-4">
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
          <button
            type="button"
            onClick={() => setItems(initialItems)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background/85 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <RotateCcw aria-hidden="true" className="size-3" />
            <span>{t("restore")}</span>
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="fader-well flex w-full flex-1 flex-col justify-center rounded-2xl p-3 sm:p-4">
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
      </div>

      <div className="p-3.5 sm:p-4">
        <div className="fader-well flex flex-col gap-3 rounded-2xl p-3 sm:p-4">
          <ReasoningTrace
            variant="ghost"
            status="done"
            summary={tHero("reasoningSummary")}
            steps={steps}
            sound
          />

          <ToolCallCard
            toolName="search_components"
            summary={tHero("tool1Summary")}
            status="success"
            durationMs={34}
            defaultOpen
            defaultTab="result"
            sound
            args={{ query: "slider switch" }}
            result={{ matches: ["slider", "switch"] }}
          />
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

function SortableAtlasCard() {
  const t = useTranslations("Landing.wall.showcase.sortable");
  const [stages, setStages] = useState<SortableListItemData[]>([
    { id: "lint", label: t("lintLabel"), description: t("lintDesc"), meta: "1.2s" },
    { id: "a11y", label: t("a11yLabel"), description: t("a11yDesc"), meta: "3.4s" },
    { id: "build", label: t("buildLabel"), description: t("buildDesc"), meta: "6.8s" },
  ]);

  return (
    <article className="fader-chassis group/card flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-6">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5">
        <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
      </div>

      <div className="flex flex-1 flex-col justify-center p-3.5 sm:p-4">
        <div className="fader-well flex flex-1 flex-col justify-center rounded-2xl p-3 sm:p-4">
          <SortableList
            sound
            aria-label={t("listLabel")}
            items={stages}
            onReorder={setStages}
          />
        </div>
      </div>

      <Link
        href="/components/sortable-list"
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

function ResizableAtlasCard() {
  const t = useTranslations("Landing.wall.showcase.resizable");

  return (
    <article className="fader-chassis group/card flex min-w-0 flex-col overflow-hidden rounded-[22px] lg:col-span-6">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-[var(--home-chassis-bar)] px-5">
        <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
      </div>

      <div className="flex flex-1 flex-col justify-center p-3.5 sm:p-4">
        <div className="fader-well flex h-56 w-full flex-col rounded-2xl p-3 sm:p-4">
          <Resizable step={5} largeStep={15}>
            <ResizablePanel defaultSize={38} minSize={28} className="bg-surface-2/40 p-3.5">
              <p className="font-mono text-[10.5px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                {t("explorerTitle")}
              </p>
              <ul className="mt-2.5 flex flex-col gap-1.5 font-mono text-xs text-foreground">
                <li className="truncate">tabs.tsx</li>
                <li className="truncate">input.tsx</li>
                <li className="truncate">ease.ts</li>
              </ul>
            </ResizablePanel>
            <ResizableHandle withHandle aria-label={t("resizeExplorer")} />
            <ResizablePanel defaultSize={62} minSize={35}>
              <Resizable orientation="vertical" step={5}>
                <ResizablePanel defaultSize={62} minSize={32} className="p-3.5">
                  <p className="text-[13px] font-medium text-foreground">{t("editorTitle")}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t("editorBody")}
                  </p>
                </ResizablePanel>
                <ResizableHandle aria-label={t("resizeTerminal")} />
                <ResizablePanel defaultSize={38} minSize={26} className="bg-surface-2/30 p-3">
                  <p className="font-mono text-[11.5px] text-muted-foreground">
                    {t("terminalBody")}
                  </p>
                </ResizablePanel>
              </Resizable>
            </ResizablePanel>
          </Resizable>
        </div>
      </div>

      <Link
        href="/components/resizable"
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
 * Section 4: open, zero-tab Component Atlas showing 8 distinct live primitives
 * across 6 right-sized exhibition cards, followed by a 4-column catalog index.
 */
export function ComponentAtlas() {
  const t = useTranslations("Landing.families");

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
          <Link
            href="/components"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("browseAll")}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        }
      >
        {t("body", { count: INSTALLABLE_COUNT })}
      </SectionHeading>

      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <WaterfallAtlasCard />
          <CalendarAtlasCard />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <NotificationAtlasCard />
          <AiTraceAtlasCard />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <SortableAtlasCard />
          <ResizableAtlasCard />
        </div>
      </div>

      <EditorialDirectoryStrip />
    </section>
  );
}
