"use client";

import {
  AudioLines,
  BookOpen,
  Blocks,
  Cpu,
  FolderPlus,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { BookmarkButton } from "@/components/micro/bookmark-button";
import { CopyBadge } from "@/components/micro/copy-badge";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";
import { LikeButton } from "@/components/micro/like-button";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { SaveIndicator, type SaveIndicatorStatus } from "@/components/micro/save-indicator";
import { ScrubNumber } from "@/components/micro/scrub-number";
import { ShareBar } from "@/components/micro/share-bar";
import { ShortcutRecorder, type ShortcutChord } from "@/components/micro/shortcut-recorder";
import { StatusDot, type StatusDotState } from "@/components/micro/status-dot";
import { AiPromptInput, type PromptAttachment } from "@/components/ui/ai-prompt-input";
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
import { FloatingDock, type FloatingDockItem } from "@/components/ui/floating-dock";
import { Label } from "@/components/ui/label";
import {
  NotificationStack,
  type NotificationStackItem,
} from "@/components/ui/notification-stack";
import { ReasoningTrace, type ReasoningStep } from "@/components/ui/reasoning-trace";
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
import { ToolCallCard, ToolCallGroup } from "@/components/ui/tool-call-card";
import { EASE_OUT } from "@/lib/ease";
import { useRouter } from "@/lib/navigation";
import { INSTALLABLE_COUNT } from "@/lib/registry";
import { useSiteSpeed } from "@/lib/site-speed";
import { cn } from "@/lib/utils";
import { useHydrated, useReducedMotionAfterHydration } from "./use-reduced-motion";

type StageMode = "controls" | "agent" | "tactile";
type AccentId = "mono" | "amber" | "cobalt" | "emerald";

type AccentPreset = {
  id: AccentId;
  swatch: string;
  accent?: string;
  accentFg?: string;
};

const ACCENT_PRESETS: readonly AccentPreset[] = [
  { id: "mono", swatch: "var(--foreground)" },
  { id: "amber", swatch: "#e57636", accent: "#e57636", accentFg: "#ffffff" },
  { id: "cobalt", swatch: "#3b82f6", accent: "#3b82f6", accentFg: "#ffffff" },
  { id: "emerald", swatch: "#10b981", accent: "#10b981", accentFg: "#042f1a" },
];

const INITIAL_ATTACHMENTS: PromptAttachment[] = [
  { id: "slider", name: "slider.tsx", meta: "4.2 KB", kind: "code" },
  { id: "ease", name: "lib/ease.ts", meta: "2.1 KB", kind: "code" },
];

function ControlsWorkspace() {
  const tCmd = useTranslations("Landing.hero.stage.command");
  const tRel = useTranslations("Landing.hero.stage.release");
  const hydrated = useHydrated();

  const [lastRan, setLastRan] = useState<string | null>(null);
  const [previewsOn, setPreviewsOn] = useState(true);
  const [canaryOn, setCanaryOn] = useState(true);
  const [traffic, setTraffic] = useState(35);
  const [latencyBudget, setLatencyBudget] = useState(140);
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

  const actions = [
    { value: "new-workspace", label: tCmd("newWorkspace"), shortcut: "mod+n", icon: FolderPlus },
    { value: "invite-member", label: tCmd("inviteMember"), shortcut: "mod+i", icon: UserPlus },
    { value: "theme-tokens", label: tCmd("themeTokens"), shortcut: "mod+t", icon: Palette },
  ];
  const navigation = [
    { value: "agent-guide", label: tCmd("agentGuide"), shortcut: "g", icon: BookOpen },
  ];
  const labelByValue = Object.fromEntries(
    [...actions, ...navigation].map((item) => [item.value, item.label]),
  );
  const version = `v1.4.${patch}`;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left bay: live Command palette */}
      <div className="fader-well flex min-w-0 flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-medium text-foreground">{tCmd("title")}</span>
          <span className="truncate font-mono text-[11px] text-muted-foreground">
            {lastRan ? tCmd("ran", { label: lastRan }) : tCmd("ready")}
          </span>
        </div>

        <Command
          sound
          labels={{ searchPlaceholder: tCmd("placeholder") }}
          onAction={(value) => setLastRan(labelByValue[value] ?? value)}
          className="w-full rounded-xl border-border/90 bg-card/75 shadow-none"
        >
          <CommandInput />
          <CommandEmpty />
          <CommandList className="max-h-[14.25rem]">
            <CommandGroup>
              <CommandGroupLabel>{tCmd("actionsGroup")}</CommandGroupLabel>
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
              <CommandGroupLabel>{tCmd("navigationGroup")}</CommandGroupLabel>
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

      {/* Right bay: live Release & Telemetry Controls */}
      <div className="fader-well flex min-w-0 flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/75 pb-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="text-[13px] font-medium text-foreground">{tRel("title")}</span>
            <span className="rounded-md border border-border bg-surface-2/80 px-2 py-0.5 font-mono text-[11px] text-foreground tabular-nums">
              {version}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 items-center rounded-md border border-border bg-card px-2">
              {hydrated ? (
                <RollingCounter
                  value={canaryOn ? traffic : 0}
                  suffix="%"
                  size="sm"
                  className="font-mono text-xs font-medium text-foreground"
                />
              ) : (
                <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                  {canaryOn ? traffic : 0}%
                </span>
              )}
            </span>
            <StatusDot status={deployState} size="sm" pulse={hydrated} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/70 px-3.5 py-3">
            <div className="min-w-0">
              <Label
                htmlFor="hero-previews-switch"
                className="block text-[13px] font-medium text-foreground"
              >
                {tRel("previews")}
              </Label>
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                {tRel("previewsSub")}
              </p>
            </div>
            <Switch
              id="hero-previews-switch"
              aria-label={tRel("previews")}
              size="sm"
              sound
              checked={previewsOn}
              onCheckedChange={(next) => {
                setPreviewsOn(next);
                pulseSave();
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/70 px-3.5 py-3">
            <div className="min-w-0">
              <Label
                htmlFor="hero-canary-switch"
                className="block text-[13px] font-medium text-foreground"
              >
                {tRel("canary")}
              </Label>
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                {tRel("canarySub")}
              </p>
            </div>
            <Switch
              id="hero-canary-switch"
              aria-label={tRel("canary")}
              size="sm"
              sound
              checked={canaryOn}
              onCheckedChange={(next) => {
                setCanaryOn(next);
                pulseSave();
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-4 rounded-xl border border-border/80 bg-card/55 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_13.75rem]">
          <Field>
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
              <div className="mb-1.5 flex items-center justify-between">
                <FieldLabel className="text-[12.5px] font-medium text-foreground">
                  {tRel("traffic")}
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

          <ScrubNumber
            label={tRel("latency")}
            value={latencyBudget}
            min={20}
            max={400}
            step={5}
            largeStep={25}
            unit="ms"
            sound
            onValueChange={(next) => {
              setLatencyBudget(next);
              pulseSave();
            }}
            className="max-w-none bg-background"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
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
              {tRel("holdLabel")}
            </HoldToConfirm>
            <SaveIndicator status={saveState} size="sm" />
          </div>

          <CopyBadge
            value="npx shadcn@latest add @faderui/slider"
            label={patch > 2 ? tRel("published", { version }) : tRel("copyLabel")}
            variant="outline"
            sound
          />
        </div>
      </div>
    </div>
  );
}

function AiPrimitivesWorkspace() {
  const t = useTranslations("Landing.hero.stage.ai");
  const [promptValue, setPromptValue] = useState(t("promptDefault"));
  const [attachments, setAttachments] = useState<PromptAttachment[]>(INITIAL_ATTACHMENTS);
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);

  const steps: ReasoningStep[] = [
    {
      id: "catalog",
      title: t("step1Title"),
      detail: t("step1Detail"),
      status: "done",
      durationMs: 140,
    },
    {
      id: "tokens",
      title: t("step2Title"),
      detail: t("step2Detail"),
      status: "done",
      durationMs: 85,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="fader-well flex min-w-0 flex-col justify-between gap-3 rounded-2xl p-4 sm:p-5 lg:col-span-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-medium text-foreground">{t("promptTitle")}</span>
          {lastSubmitted ? (
            <span className="max-w-[14rem] truncate font-mono text-[11px] text-success">
              {t("submittedNote", { text: lastSubmitted })}
            </span>
          ) : null}
        </div>

        <AiPromptInput
          value={promptValue}
          onValueChange={setPromptValue}
          attachments={attachments}
          onRemoveAttachment={(id) =>
            setAttachments((items) => items.filter((item) => item.id !== id))
          }
          onSubmit={(submitted) => {
            setLastSubmitted(submitted);
            setPromptValue("");
          }}
          labels={{ placeholder: t("promptPlaceholder") }}
          sound
          className="bg-background/90 shadow-none"
        />
      </div>

      <div className="fader-well flex min-w-0 flex-col justify-between gap-3.5 rounded-2xl p-4 sm:p-5 lg:col-span-6">
        <ReasoningTrace
          variant="surface"
          status="done"
          summary={t("reasoningSummary")}
          steps={steps}
          defaultOpen
          sound
          className="bg-card/85 shadow-none"
        />

        <ToolCallGroup className="bg-card/85 shadow-none">
          <ToolCallCard
            toolName="search_components"
            summary={t("tool1Summary")}
            status="success"
            durationMs={34}
            sound
            args={{ query: "slider switch sound", category: "components" }}
            result={{ matches: ["slider", "switch"], agentVerified: true }}
          />
          <ToolCallCard
            toolName="get_install_command"
            summary={t("tool2Summary")}
            status="success"
            durationMs={12}
            sound
            args={{ slug: "slider", packageManager: "bun" }}
            result={{ command: "bunx --bun shadcn@latest add @faderui/slider" }}
          />
        </ToolCallGroup>
      </div>
    </div>
  );
}

function TactileWorkspace() {
  const t = useTranslations("Landing.hero.stage.tactile");
  const initialNotifications: NotificationStackItem[] = [
    {
      id: "reg",
      title: t("notif1Title"),
      description: t("notif1Desc", { count: INSTALLABLE_COUNT }),
      timestamp: t("notif1Time"),
      tone: "highlight",
    },
    {
      id: "agent",
      title: t("notif2Title"),
      description: t("notif2Desc"),
      timestamp: t("notif2Time"),
      tone: "default",
    },
    {
      id: "audio",
      title: t("notif3Title"),
      description: t("notif3Desc"),
      timestamp: t("notif3Time"),
      tone: "muted",
    },
  ];
  const [notifications, setNotifications] = useState<NotificationStackItem[]>(initialNotifications);
  const [chord, setChord] = useState<ShortcutChord>(["Meta", "K"]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="fader-well flex min-w-0 flex-col justify-between gap-3 rounded-2xl p-4 sm:p-5 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-medium text-foreground">
            {t("notificationsTitle")}
          </span>
          {notifications.length < initialNotifications.length ? (
            <Button
              variant="outline"
              size="sm"
              sound
              onClick={() => setNotifications(initialNotifications)}
              className="h-7 gap-1 px-2 text-xs"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>{t("restore")}</span>
            </Button>
          ) : null}
        </div>
        <NotificationStack
          notifications={notifications}
          onDismiss={(id) =>
            setNotifications((items) => items.filter((item) => item.id !== id))
          }
          onClearAll={() => setNotifications([])}
          sound
          className="max-w-none bg-card/85 shadow-none"
        />
      </div>

      <div className="fader-well flex min-w-0 flex-col justify-between gap-5 rounded-2xl p-4 sm:p-5 lg:col-span-5">
        <div>
          <span className="block text-[12.5px] font-medium text-foreground">
            {t("shortcutTitle")}
          </span>
          <ShortcutRecorder
            label={t("shortcutLabel")}
            value={chord}
            onValueChange={setChord}
            sound
            className="mt-3 max-w-none"
          />
        </div>

        <div className="border-t border-border/75 pt-4">
          <span className="block text-[12px] font-medium text-muted-foreground">
            {t("microLabel")}
          </span>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <LikeButton count={42} defaultLiked sound />
            <BookmarkButton sound />
            <ShareBar url="https://faderui.pages.dev" title="Fader UI" sound />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Dominant hero centerpiece: a sculpted live Fader UI studio console with
 * 3 switchable interactive workspaces, live scoped `--fader-accent` theming,
 * Speed fader control, and a real spring-magnified FloatingDock.
 */
export function HeroStage() {
  const t = useTranslations("Landing.hero.stage");
  const router = useRouter();
  const reduced = useReducedMotionAfterHydration();
  const speed = useSiteSpeed();
  const [mode, setMode] = useState<StageMode>("controls");
  const [accent, setAccent] = useState<AccentPreset>(ACCENT_PRESETS[0]);

  const tokenStyle: CSSProperties | undefined = accent.accent
    ? ({
        "--fader-accent": accent.accent,
        "--fader-accent-foreground": accent.accentFg ?? "#ffffff",
      } as CSSProperties)
    : undefined;

  const dockItems: FloatingDockItem[] = [
    {
      id: "controls",
      label: t("dock.controls"),
      icon: <SlidersHorizontal className="size-4" />,
      shortcut: "1",
      onSelect: () => setMode("controls"),
    },
    {
      id: "agent",
      label: t("dock.ai"),
      icon: <Cpu className="size-4" />,
      shortcut: "2",
      onSelect: () => setMode("agent"),
    },
    {
      id: "tactile",
      label: t("dock.tactile"),
      icon: <Sparkles className="size-4" />,
      shortcut: "3",
      onSelect: () => setMode("tactile"),
    },
    {
      id: "components",
      label: t("dock.components"),
      icon: <Blocks className="size-4" />,
      onSelect: () => router.push("/components"),
    },
    {
      id: "sounds",
      label: t("dock.sounds"),
      icon: <AudioLines className="size-4" />,
      onSelect: () => router.push("/sounds"),
    },
    {
      id: "themes",
      label: t("dock.themes"),
      icon: <Palette className="size-4" />,
      onSelect: () => router.push("/themes"),
    },
  ];

  const transition = reduced
    ? { duration: 0.08, ease: EASE_OUT }
    : { duration: Math.max(0.14, 0.24 / speed), ease: EASE_OUT };

  return (
    <section
      aria-label={t("regionLabel")}
      style={tokenStyle}
      className="relative mx-auto mt-7 w-full max-w-[74rem] sm:mt-8"
    >
      {/* Calibrated fader tick scale crowning the console */}
      <div aria-hidden="true" className="fader-ticks mx-auto mb-3 max-w-[44rem]" />

      {/* Main machined enclosure */}
      <div className="fader-chassis overflow-hidden rounded-[22px] sm:rounded-[26px]">
        {/* Top console chrome bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b border-border/80 bg-[var(--home-chassis-bar)] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 max-w-full items-center gap-3 overflow-x-auto">
            <SegmentedControl
              size="sm"
              sound
              aria-label={t("modeLabel")}
              value={mode}
              onValueChange={(next) => {
                if (next) setMode(next as StageMode);
              }}
              className="rounded-lg p-0.5"
            >
              <SegmentedControlItem value="controls" className="h-7 px-2.5 text-xs">
                {t("modes.controls")}
              </SegmentedControlItem>
              <SegmentedControlItem value="agent" className="h-7 px-2.5 text-xs">
                {t("modes.agent")}
              </SegmentedControlItem>
              <SegmentedControlItem value="tactile" className="h-7 px-2.5 text-xs">
                {t("modes.tactile")}
              </SegmentedControlItem>
            </SegmentedControl>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live scoped --fader-accent swatch switcher */}
            <fieldset
              aria-label={t("accentLabel")}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background/80 px-1.5 py-1"
            >
              {ACCENT_PRESETS.map((preset) => {
                const selected = preset.id === accent.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={t(`accents.${preset.id}`)}
                    title={t(`accents.${preset.id}`)}
                    onClick={() => setAccent(preset)}
                    className={cn(
                      "inline-flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      selected ? "bg-surface-2 ring-1 ring-border-strong" : "hover:bg-surface-2/60",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 rounded-full transition-transform",
                        selected && "scale-110",
                      )}
                      style={{ backgroundColor: preset.swatch }}
                    />
                  </button>
                );
              })}
            </fieldset>

            <SpeedQuickToggle className="h-8 bg-background/80" />
          </div>
        </div>

        {/* Recessed live workspace bay */}
        <div className="p-3.5 sm:p-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={transition}
            >
              {mode === "controls" ? (
                <ControlsWorkspace />
              ) : mode === "agent" ? (
                <AiPrimitivesWorkspace />
              ) : (
                <TactileWorkspace />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Grounded lower dock rail */}
        <div className="flex items-center justify-center border-t border-border/75 bg-[var(--home-chassis-bar)] px-3 py-3">
          <FloatingDock
            items={dockItems}
            activeId={mode}
            sound
            aria-label={t("dock.label")}
          />
        </div>
      </div>
    </section>
  );
}
