"use client";

import {
  ArrowUpRight,
  BookOpen,
  FolderPlus,
  Palette,
  Play,
  UserPlus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { STAGE_DOTS } from "@/components/app/docs/doc-layout";
import { BookmarkButton } from "@/components/micro/bookmark-button";
import { CopyBadge } from "@/components/micro/copy-badge";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";
import { LikeButton } from "@/components/micro/like-button";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { SaveIndicator, type SaveIndicatorStatus } from "@/components/micro/save-indicator";
import { ShareBar } from "@/components/micro/share-bar";
import { StatusDot, type StatusDotState } from "@/components/micro/status-dot";
import { Calendar, type CalendarValue } from "@/components/ui/calendar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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
import { componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findCategory, registry } from "@/lib/registry";
import {
  clickSound,
  confirmSound,
  detentSound,
  latchSound,
  notifySound,
  popInSound,
  type Sound,
  sharpClickSound,
  snapSound,
  successChimeSound,
  tickSound,
  toggleOnSound,
  whooshSound,
} from "@/lib/sounds";
import { cn } from "@/lib/utils";
import { TileFrame } from "./live-tile";
import { WRAP } from "./section-heading";
import { WALL_FILTERS, type WallFilter, wallTiles } from "./wall-picks";

const CATEGORY_COUNTS: Record<Exclude<WallFilter, "all">, number> = {
  components: findCategory("components")?.components.length ?? 55,
  "micro-interactions": findCategory("micro-interactions")?.components.length ?? 14,
  sounds: findCategory("sounds")?.components.length ?? 28,
};

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const BAR_SLOTS_3 = ["b0", "b1", "b2"] as const;
const BAR_SLOTS_5 = ["b0", "b1", "b2", "b3", "b4"] as const;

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

type SoundPadSpec = {
  slug:
    | "click"
    | "sharp-click"
    | "tick"
    | "detent"
    | "latch"
    | "snap"
    | "toggle-on"
    | "confirm"
    | "success-chime"
    | "notify"
    | "pop-in"
    | "whoosh";
  sound: Sound;
  bars: readonly [number, number, number, number, number];
};

const SOUNDBOARD_PADS: readonly SoundPadSpec[] = [
  { slug: "click", sound: clickSound, bars: [4, 12, 7, 10, 5] },
  { slug: "sharp-click", sound: sharpClickSound, bars: [3, 14, 5, 8, 3] },
  { slug: "tick", sound: tickSound, bars: [4, 9, 4, 6, 3] },
  { slug: "detent", sound: detentSound, bars: [5, 8, 12, 6, 4] },
  { slug: "latch", sound: latchSound, bars: [6, 11, 5, 10, 4] },
  { slug: "snap", sound: snapSound, bars: [3, 13, 8, 5, 4] },
  { slug: "toggle-on", sound: toggleOnSound, bars: [4, 7, 10, 13, 7] },
  { slug: "confirm", sound: confirmSound, bars: [5, 11, 6, 13, 8] },
  { slug: "success-chime", sound: successChimeSound, bars: [5, 9, 12, 14, 9] },
  { slug: "notify", sound: notifySound, bars: [4, 10, 13, 8, 5] },
  { slug: "pop-in", sound: popInSound, bars: [4, 12, 9, 6, 4] },
  { slug: "whoosh", sound: whooshSound, bars: [3, 7, 11, 13, 6] },
];

const PITCH_OPTIONS = [0.8, 1, 1.25] as const;

type PendingAudio = { sound: Sound; pitch?: number };

/** Shared helper that auto-unmutes SiteSoundProvider and triggers synthesis cleanly on first click. */
function useAutoAudition() {
  const { enabled, setEnabled } = useSiteSound();
  const pendingRef = useRef<PendingAudio | null>(null);

  useEffect(() => {
    if (!enabled || !pendingRef.current) return;
    const next = pendingRef.current;
    pendingRef.current = null;
    next.sound.play(next.pitch ? { pitch: next.pitch } : undefined);
  }, [enabled]);

  const audition = (sound: Sound, pitch?: number) => {
    if (!enabled) {
      pendingRef.current = { sound, pitch };
      setEnabled(true);
      return;
    }
    sound.play(pitch ? { pitch } : undefined);
  };

  return { enabled, setEnabled, audition };
}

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
          <SegmentedControlItem
            key={filter}
            value={filter}
            className="px-2 text-xs sm:px-3 sm:text-sm"
          >
            <span>{t(`filters.${filter}`)}</span>
            {filter !== "all" ? (
              <span className="ml-1.5 hidden font-mono text-[11px] text-ink-3 tabular-nums sm:inline">
                {CATEGORY_COUNTS[filter]}
              </span>
            ) : null}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}

function CommandShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.command");
  const [lastRan, setLastRan] = useState<string | null>(null);

  const actions = [
    { value: "new-workspace", label: t("newWorkspace"), shortcut: "mod+n", icon: FolderPlus },
    { value: "invite-member", label: t("inviteMember"), shortcut: "mod+i", icon: UserPlus },
    { value: "theme-tokens", label: t("themeTokens"), shortcut: "mod+t", icon: Palette },
  ];

  const navigation = [
    { value: "agent-guide", label: t("agentGuide"), shortcut: "g", icon: BookOpen },
  ];

  const labelByValue = Object.fromEntries(
    [...actions, ...navigation].map((item) => [item.value, item.label]),
  );

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background lg:col-span-4">
      <div
        style={STAGE_DOTS}
        className="flex flex-1 items-center justify-center p-4 sm:p-5"
      >
        <Command
          sound
          labels={{ searchPlaceholder: t("placeholder") }}
          onAction={(value) => setLastRan(labelByValue[value] ?? value)}
          className="w-full max-w-[23.5rem] rounded-xl border-border-strong shadow-[0_14px_34px_-20px_rgb(0_0_0/0.25)] dark:shadow-[0_18px_44px_-20px_rgb(0_0_0/0.8)]"
        >
          <CommandInput />
          <CommandEmpty />
          <CommandList className="max-h-[15.25rem]">
            <CommandGroup>
              <CommandGroupLabel>{t("actionsGroup")}</CommandGroupLabel>
              {actions.map((item) => (
                <CommandItem key={item.value} value={item.value} shortcut={item.shortcut}>
                  <CommandItemIcon>
                    <item.icon />
                  </CommandItemIcon>
                  <CommandItemText>{item.label}</CommandItemText>
                  <CommandShortcut />
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              <CommandGroupLabel>{t("navigationGroup")}</CommandGroupLabel>
              {navigation.map((item) => (
                <CommandItem key={item.value} value={item.value} shortcut={item.shortcut}>
                  <CommandItemIcon>
                    <item.icon />
                  </CommandItemIcon>
                  <CommandItemText>{item.label}</CommandItemText>
                  <CommandShortcut />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </div>

      <Link
        href="/components/command"
        className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs transition-colors hover:bg-card/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-3 transition-colors group-hover/cell:text-foreground">
          <span className="max-w-[12.5rem] truncate">
            {lastRan ? t("ran", { label: lastRan }) : t("meta")}
          </span>
          <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function ReleaseControlsShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.release");
  const [previewsOn, setPreviewsOn] = useState(true);
  const [canaryOn, setCanaryOn] = useState(true);
  const [traffic, setTraffic] = useState(35);
  const [patch, setPatch] = useState(2);
  const [saveState, setSaveState] = useState<SaveIndicatorStatus>("saved");
  const [deployState, setDeployState] = useState<StatusDotState>("online");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deployTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (deployTimerRef.current) clearTimeout(deployTimerRef.current);
    },
    [],
  );

  const pulseSave = () => {
    setSaveState("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => setSaveState("saved"), 450);
  };

  const version = `v1.4.${patch}`;

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background lg:col-span-4">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[13px] font-medium text-foreground">
            {t("panelTitle")}
          </span>
          <span className="rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {version}
          </span>
        </div>
        <StatusDot status={deployState} />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="flex flex-col divide-y divide-border/70">
          <div className="flex items-center justify-between gap-3 pb-3.5">
            <div className="min-w-0">
              <Label
                htmlFor="showcase-previews-switch"
                className="block text-[13px] font-normal text-foreground"
              >
                {t("previews")}
              </Label>
              <p className="mt-0.5 text-[11.5px] text-ink-3">{t("previewsSub")}</p>
            </div>
            <Switch
              id="showcase-previews-switch"
              size="sm"
              sound
              checked={previewsOn}
              onCheckedChange={(next) => {
                setPreviewsOn(next);
                pulseSave();
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 py-3.5">
            <div className="min-w-0">
              <Label
                htmlFor="showcase-canary-switch"
                className="block text-[13px] font-normal text-foreground"
              >
                {t("canary")}
              </Label>
              <p className="mt-0.5 text-[11.5px] text-ink-3">{t("canarySub")}</p>
            </div>
            <Switch
              id="showcase-canary-switch"
              size="sm"
              sound
              checked={canaryOn}
              onCheckedChange={(next) => {
                setCanaryOn(next);
                pulseSave();
              }}
            />
          </div>

          <Field className="pt-3.5">
            <Slider
              value={traffic}
              min={0}
              max={100}
              step={5}
              sound
              size="sm"
              disabled={!canaryOn}
              format={(v) => `${v}%`}
              onValueChange={(next) => {
                setTraffic(next as number);
                pulseSave();
              }}
            >
              <div className="mb-1 flex items-center justify-between">
                <FieldLabel className="text-[12.5px] font-normal text-foreground">
                  {t("traffic")}
                </FieldLabel>
                <SliderValue className="font-mono text-xs text-muted-foreground" />
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb />
                </SliderTrack>
              </SliderControl>
            </Slider>
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <HoldToConfirm
            variant="primary"
            durationMs={650}
            sound
            className="h-9 px-3.5 text-xs"
            onConfirm={() => {
              setPatch((n) => n + 1);
              setDeployState("syncing");
              setSaveState("saved");
              if (deployTimerRef.current) clearTimeout(deployTimerRef.current);
              deployTimerRef.current = setTimeout(() => setDeployState("online"), 900);
            }}
          >
            {t("holdLabel")}
          </HoldToConfirm>
          <SaveIndicator status={saveState} size="sm" />
        </div>
      </div>

      <Link
        href="/micro-interactions/hold-to-confirm"
        className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs transition-colors hover:bg-card/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-3 transition-colors group-hover/cell:text-foreground">
          <span>{patch > 2 ? t("published", { version }) : t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function CalendarShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.calendar");
  const [range, setRange] = useState<CalendarValue>(["2026-10-12", "2026-10-18"]);
  const rangeSummary = formatRangeMeta(
    range,
    (count) => t("days", { count }),
    t("selectHint"),
  );

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background lg:col-span-4">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-5">
        <span className="shrink-0 text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
        <span className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
          {rangeSummary}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center px-3 py-4 sm:px-4">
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

      <Link
        href="/components/calendar"
        className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs transition-colors hover:bg-card/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-3 transition-colors group-hover/cell:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function WaterfallShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.waterfall");
  const [expanded, setExpanded] = useState<string[]>(["render", "bundle"]);
  const [range, setRange] = useState<[number, number]>([0, 900]);
  const rows = visibleWaterfallRows(TRACE_ITEMS, expanded);

  const presets: readonly { key: "full" | "firstHalf" | "secondHalf"; range: [number, number] }[] = [
    { key: "full", range: [0, 900] },
    { key: "firstHalf", range: [0, 500] },
    { key: "secondHalf", range: [400, 900] },
  ];

  const windowMs = range[1] - range[0];

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background lg:col-span-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
          <span className="inline-flex items-center rounded-md border border-border bg-card px-2 py-0.5">
            <RollingCounter
              value={windowMs}
              suffix=" ms"
              size="sm"
              className="font-mono text-xs font-medium text-foreground"
            />
          </span>
        </div>

        <div className="flex items-center gap-1">
          {presets.map((preset) => {
            const active = range[0] === preset.range[0] && range[1] === preset.range[1];
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(preset.range)}
                className={cn(
                  "h-7 cursor-pointer rounded-lg border px-2.5 font-mono text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-border-strong bg-surface-2 text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                {t(preset.key)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-x-auto">
        <Waterfall
          aria-label={t("traceLabel")}
          items={TRACE_ITEMS}
          columns={3}
          range={range}
          expanded={expanded}
          onExpandedChange={setExpanded}
          format={TRACE_FORMAT}
          sound
          className="min-w-[30rem] flex-1 rounded-none border-0 bg-transparent shadow-none"
        >
          <WaterfallHeaderRow className="bg-card/50">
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
              <WaterfallBar
                tone="accent"
                className={TRACE_BAR_DEPTH[item.value] ?? ""}
              />
            </WaterfallRow>
          ))}
        </Waterfall>
      </div>

      <Link
        href="/components/waterfall"
        className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs transition-colors hover:bg-card/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-3 transition-colors group-hover/cell:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function MicroAndAudioShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.microAudio");
  const { enabled, setEnabled, audition } = useAutoAudition();
  const [activePad, setActivePad] = useState<string>("click");

  const miniPads = [
    { id: "click", label: t("click"), sound: clickSound, bars: [5, 11, 7] },
    { id: "detent", label: t("detent"), sound: detentSound, bars: [4, 9, 5] },
    { id: "confirm", label: t("confirm"), sound: confirmSound, bars: [5, 10, 8] },
    { id: "latch", label: t("latch"), sound: latchSound, bars: [6, 10, 4] },
    { id: "popIn", label: t("popIn"), sound: popInSound, bars: [4, 12, 6] },
    { id: "notify", label: t("notify"), sound: notifySound, bars: [5, 11, 6] },
  ] as const;

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background lg:col-span-4">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-foreground">{t("microHeading")}</span>
          <CopyBadge
            value="npx shadcn@latest add @faderui/button"
            label={t("copyLabel")}
            variant="outline"
            sound
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <LikeButton count={42} defaultLiked sound />
          <BookmarkButton sound />
          <ShareBar
            url="https://faderui.pages.dev"
            title="Fader UI"
            sound
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3.5 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-foreground">{t("audioHeading")}</span>
          {enabled ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
              <Volume2 aria-hidden="true" className="size-3" />
              <span>{t("audioMeta")}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setEnabled(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <VolumeX aria-hidden="true" className="size-3" />
              <span>{t("muted")}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {miniPads.map((pad) => {
            const isActive = activePad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                onClick={() => {
                  setActivePad(pad.id);
                  audition(pad.sound);
                }}
                className={cn(
                  "press group/pad flex h-10 cursor-pointer items-center justify-between gap-1.5 rounded-lg border px-2.5 text-xs font-medium shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActive
                    ? "border-border-strong bg-surface-2 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-border-strong hover:bg-surface-2 hover:text-foreground",
                )}
              >
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Play
                    aria-hidden="true"
                    className={cn(
                      "size-2.5 shrink-0 fill-current transition-colors",
                      isActive
                        ? "text-foreground"
                        : "text-ink-3 group-hover/pad:text-foreground",
                    )}
                  />
                  <span className="truncate">{pad.label}</span>
                </span>
                <span aria-hidden="true" className="flex h-3 shrink-0 items-end gap-0.5">
                  {pad.bars.map((height, index) => (
                    <span
                      key={`${pad.id}-${BAR_SLOTS_3[index]}`}
                      style={{ height: `${height}px` }}
                      className={cn(
                        "w-0.5 rounded-full transition-colors",
                        isActive ? "bg-foreground" : "bg-ink-3/70",
                      )}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Link
        href="/sounds"
        className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs transition-colors hover:bg-card/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="truncate font-medium text-foreground">{t("title")}</span>
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11.5px] text-ink-3 transition-colors group-hover/cell:text-foreground">
          <span>{t("meta")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

/**
 * Compact 4×3 Web Audio soundboard for the Homepage "Sounds" tab:
 * unmistakable pressable Play button on every pad, shared pitch control in
 * the footer, auto-unmute on click, and direct links to each preset's source.
 */
function SoundsShowcaseGrid() {
  const t = useTranslations("Landing.wall.soundboard");
  const { enabled, audition } = useAutoAudition();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [pitch, setPitch] = useState<(typeof PITCH_OPTIONS)[number]>(1);

  return (
    <div>
      <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
        {SOUNDBOARD_PADS.map((pad) => {
          const isActive = activeSlug === pad.slug;
          const name = t(`items.${pad.slug}.name`);
          return (
            <article
              key={pad.slug}
              className={cn(
                "flex min-h-[8.5rem] flex-col justify-between bg-background p-4 transition-colors",
                isActive ? "bg-card/70" : "hover:bg-card/45",
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13.5px] font-medium text-foreground">{name}</span>
                  <Link
                    href={componentPath("sounds", pad.slug)}
                    aria-label={t("inspectAria", { name })}
                    className="-mt-0.5 -mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                  >
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {t(`items.${pad.slug}.note`)}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-label={t("playAria", { name })}
                  onClick={() => {
                    setActiveSlug(pad.slug);
                    audition(pad.sound, pitch);
                  }}
                  className={cn(
                    "press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border-strong bg-card text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground",
                  )}
                >
                  <Play aria-hidden="true" className="size-3 fill-current" />
                  <span>{t("play")}</span>
                </button>

                <span aria-hidden="true" className="flex h-4 shrink-0 items-end gap-[2.5px]">
                  {pad.bars.map((height, index) => (
                    <span
                      key={`${pad.slug}-${BAR_SLOTS_5[index]}`}
                      style={{ height: `${height}px` }}
                      className={cn(
                        "w-[2px] rounded-full transition-colors duration-150",
                        isActive ? "bg-foreground" : "bg-ink-3/50",
                      )}
                    />
                  ))}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/50 px-5 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            {enabled ? (
              <Volume2 aria-hidden="true" className="size-3.5 text-ink-3" />
            ) : (
              <VolumeX aria-hidden="true" className="size-3.5 text-ink-3" />
            )}
            <span>{enabled ? t("note") : t("mutedNote")}</span>
          </span>

          <fieldset
            aria-label={t("pitchLabel")}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background p-0.5"
          >
            <span aria-hidden="true" className="px-1.5 text-[11px] text-ink-3">
              {t("pitchLabel")}
            </span>
            {PITCH_OPTIONS.map((option) => {
              const selected = pitch === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPitch(option)}
                  className={cn(
                    "h-6 cursor-pointer rounded-md px-2 font-mono text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    selected
                      ? "bg-surface-2 text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option}×
                </button>
              );
            })}
          </fieldset>
        </div>

        <Link
          href="/sounds"
          className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span>{t("browseAll", { count: CATEGORY_COUNTS.sounds })}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

/**
 * Architectural monochrome live showcase frame: category switcher + quiet
 * Slow-mo toggle along the top bar, 2-row 12-column bento canvas on Showcase,
 * uniform 3×2 galleries on Components/Interactions, and a compact 4×3 Web Audio
 * soundboard on Sounds.
 */
export function LiveWall({ className }: { className?: string }) {
  const t = useTranslations("Landing.wall");
  const [filter, setFilter] = useState<WallFilter>("all");
  const tiles =
    filter === "all" || filter === "sounds" ? [] : wallTiles(registry, filter);

  return (
    <section
      id="wall"
      aria-labelledby="wall-heading"
      className={cn(WRAP, "scroll-mt-20", className)}
    >
      <h2 id="wall-heading" className="sr-only">
        {t("title")}
      </h2>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-4 py-2.5 sm:px-5">
          <WallFilterControl value={filter} onChange={setFilter} />

          <div className="flex items-center gap-3">
            <SpeedQuickToggle />
            <Link
              href="/themes"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>{t("themesLink")}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>

        {filter === "all" ? (
          <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-12">
            <CommandShowcaseCell />
            <ReleaseControlsShowcaseCell />
            <CalendarShowcaseCell />
            <WaterfallShowcaseCell />
            <MicroAndAudioShowcaseCell />
          </div>
        ) : filter === "sounds" ? (
          <SoundsShowcaseGrid />
        ) : (
          <div>
            <TileFrame
              tiles={tiles}
              layout="wall"
              compact={filter === "micro-interactions"}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/50 px-5 py-3 text-xs">
              <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                {t("footer.showing", {
                  shown: tiles.length,
                  total: CATEGORY_COUNTS[filter],
                })}
              </span>
              <Link
                href={filter === "components" ? "/components" : "/micro-interactions"}
                className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span>
                  {filter === "components"
                    ? t("footer.browseComponents", { count: CATEGORY_COUNTS.components })
                    : t("footer.browseMicro", { count: CATEGORY_COUNTS["micro-interactions"] })}
                </span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
