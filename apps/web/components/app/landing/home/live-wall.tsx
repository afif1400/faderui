"use client";

import { ArrowUpRight, BookOpen, FolderPlus, Palette, UserPlus } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Button } from "@/components/ui/button";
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
import { Link } from "@/lib/navigation";
import { findCategory, registry } from "@/lib/registry";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { confirmSound } from "@/lib/sounds/confirm";
import { detentSound } from "@/lib/sounds/detent";
import { latchSound } from "@/lib/sounds/latch";
import { cn } from "@/lib/utils";
import { TileFrame } from "./live-tile";
import { WRAP } from "./section-heading";
import { WALL_FILTERS, type WallFilter, wallTiles } from "./wall-picks";

const CATEGORY_COUNTS: Record<Exclude<WallFilter, "all">, number> = {
  components: findCategory("components")?.components.length ?? 55,
  "micro-interactions": findCategory("micro-interactions")?.components.length ?? 14,
  sounds: findCategory("sounds")?.components.length ?? 28,
};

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
    <article className="group/cell flex min-w-0 flex-col bg-background">
      <div className="flex flex-1 items-center justify-center p-6 sm:p-7">
        <Command
          sound
          labels={{ searchPlaceholder: t("placeholder") }}
          onAction={(value) => setLastRan(labelByValue[value] ?? value)}
          className="max-w-[23rem] rounded-xl border-border-strong shadow-[0_14px_34px_-20px_rgb(0_0_0/0.35)] dark:shadow-[0_18px_44px_-20px_rgb(0_0_0/0.8)]"
        >
          <CommandInput />
          <CommandEmpty />
          <CommandList className="max-h-[15.5rem]">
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
          <span className="max-w-[14rem] truncate">
            {lastRan ? t("ran", { label: lastRan }) : t("meta")}
          </span>
          <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
        </span>
      </Link>
    </article>
  );
}

function ControlsShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.controls");
  const [emailOn, setEmailOn] = useState(true);
  const [digestOn, setDigestOn] = useState(false);
  const [threshold, setThreshold] = useState(70);
  const [lastCall, setLastCall] = useState('agent.act("setValue", 0.7)');

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background">
      <div className="flex flex-1 items-center justify-center p-6 sm:p-7">
        <div className="flex w-full max-w-[21.5rem] flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
            <span className="text-[13px] font-medium text-foreground">{t("panelTitle")}</span>
            <span className="rounded-full border border-border-strong bg-surface-2 px-2 py-0.5 font-mono text-[10.5px] text-foreground">
              {t("badge")}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Label htmlFor="hero-email-switch" className="block text-[13px] font-normal text-foreground">
                {t("email")}
              </Label>
              <p className="mt-0.5 text-[11.5px] text-ink-3">{t("emailSub")}</p>
            </div>
            <Switch
              id="hero-email-switch"
              size="sm"
              sound
              checked={emailOn}
              onCheckedChange={(next) => {
                setEmailOn(next);
                setLastCall(`agent.act("setChecked", ${next})`);
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Label htmlFor="hero-digest-switch" className="block text-[13px] font-normal text-foreground">
                {t("digest")}
              </Label>
              <p className="mt-0.5 text-[11.5px] text-ink-3">{t("digestSub")}</p>
            </div>
            <Switch
              id="hero-digest-switch"
              size="sm"
              sound
              checked={digestOn}
              onCheckedChange={(next) => {
                setDigestOn(next);
                setLastCall(`agent.act("setChecked", ${next})`);
              }}
            />
          </div>

          <Field className="pt-0.5">
            <Slider
              value={threshold}
              min={0}
              max={100}
              step={5}
              sound
              size="sm"
              format={(v) => (v / 100).toFixed(2)}
              onValueChange={(next) => {
                const numeric = next as number;
                setThreshold(numeric);
                setLastCall(`agent.act("setValue", ${(numeric / 100).toFixed(2)})`);
              }}
            >
              <div className="mb-1 flex items-center justify-between">
                <FieldLabel className="text-[12.5px] font-normal text-foreground">
                  {t("threshold")}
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

          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-2 font-mono text-[11px] text-muted-foreground">
            <span className="truncate text-foreground/90">{lastCall}</span>
            <span className="shrink-0 text-foreground">{t("synced")}</span>
          </div>
        </div>
      </div>

      <Link
        href="/components/slider"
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

function CounterAudioShowcaseCell() {
  const t = useTranslations("Landing.wall.showcase.counterAudio");
  const [amount, setAmount] = useState(1248);
  const [activePad, setActivePad] = useState<string>("click");

  const playClick = useSound(clickSound);
  const playDetent = useSound(detentSound);
  const playConfirm = useSound(confirmSound);
  const playLatch = useSound(latchSound);

  const pads = [
    { id: "click", label: t("click"), play: playClick, bars: [5, 11, 7] },
    { id: "detent", label: t("detent"), play: playDetent, bars: [4, 8, 5] },
    { id: "confirm", label: t("confirm"), play: playConfirm, bars: [5, 10, 6] },
    { id: "latch", label: t("latch"), play: playLatch, bars: [6, 9, 4] },
  ];

  return (
    <article className="group/cell flex min-w-0 flex-col bg-background">
      <div className="flex flex-1 items-center justify-center p-6 sm:p-7">
        <div className="flex w-full max-w-[21.5rem] flex-col gap-3.5 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-background px-4 py-4">
            <RollingCounter
              value={amount}
              prefix="$"
              size="lg"
              format={(num) => num.toLocaleString("en-US")}
            />
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2.5 font-mono text-[11.5px]"
                onClick={() => setAmount((v) => Math.max(0, v - 125))}
              >
                -125
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2.5 font-mono text-[11.5px]"
                onClick={() => setAmount((v) => v + 1)}
              >
                +1
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="h-7 px-2.5 font-mono text-[11.5px]"
                onClick={() => setAmount((v) => v + 250)}
              >
                +250
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {pads.map((pad) => {
              const isActive = activePad === pad.id;
              return (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => {
                    setActivePad(pad.id);
                    pad.play();
                  }}
                  className={cn(
                    "press flex h-11 cursor-pointer items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isActive
                      ? "border-border-strong bg-surface-2 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground",
                  )}
                >
                  <span>{pad.label}</span>
                  <span aria-hidden="true" className="flex h-3 items-end gap-0.5">
                    {pad.bars.map((height) => (
                      <span
                        key={`${pad.id}-${height}`}
                        style={{ height: `${height}px` }}
                        className={cn(
                          "w-0.5 rounded-full transition-colors",
                          isActive ? "bg-foreground" : "bg-ink-3",
                        )}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Link
        href="/sounds"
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

/**
 * Clean monochrome live showcase frame: category switcher + quiet Slow-mo
 * toggle along the top bar, interactive 3-column showcase canvas by default,
 * and live category previews when filtering Components, Micro-interactions,
 * or Sounds.
 */
export function LiveWall({ className }: { className?: string }) {
  const t = useTranslations("Landing.wall");
  const [filter, setFilter] = useState<WallFilter>("all");
  const tiles = filter === "all" ? [] : wallTiles(registry, filter);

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
          <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-3">
            <CommandShowcaseCell />
            <ControlsShowcaseCell />
            <CounterAudioShowcaseCell />
          </div>
        ) : (
          <TileFrame tiles={tiles} layout="wall" />
        )}
      </div>
    </section>
  );
}
