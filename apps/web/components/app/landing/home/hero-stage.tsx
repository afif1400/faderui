"use client";

import {
  ArrowUpRight,
  AudioLines,
  BookOpen,
  FolderPlus,
  Gauge,
  MousePointer2,
  Palette,
  RotateCcw,
  ScanSearch,
  Share,
  UserPlus,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { MorphButton } from "@/components/micro/morph-button";
import { ShortcutRecorder, type ShortcutChord } from "@/components/micro/shortcut-recorder";
import { AiPromptInput, type PromptAttachment } from "@/components/ui/ai-prompt-input";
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
import {
  OTPInput,
  OTPInputGroup,
  OTPInputSeparator,
  OTPInputSlot,
} from "@/components/ui/otp-input";
import {
  type ListData,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const INITIAL_ATTACHMENTS: PromptAttachment[] = [
  { id: "slider", name: "slider.tsx", meta: "4.2 KB", kind: "code" },
  { id: "ease", name: "lib/ease.ts", meta: "2.1 KB", kind: "code" },
];

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function BentoCard({
  title,
  href,
  meta,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  href: string;
  meta?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={cn(
        "fader-chassis group/bento flex min-w-0 flex-col overflow-hidden rounded-[20px]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-[var(--home-chassis-bar)] px-4 py-2.5 sm:px-5">
        <Link
          href={href}
          prefetch={false}
          className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:text-[var(--home-accent-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="truncate">{title}</span>
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/bento:translate-x-0.5 group-hover/bento:-translate-y-0.5 group-hover/bento:text-foreground motion-reduce:transition-none motion-reduce:group-hover/bento:translate-none"
          />
        </Link>
        {meta ? <div className="min-w-0 shrink-0">{meta}</div> : null}
      </div>

      <div className={cn("flex flex-1 flex-col p-3.5 sm:p-4", bodyClassName)}>{children}</div>
    </article>
  );
}

function CommandBentoCard() {
  const t = useTranslations("Landing.hero.stage.command");
  const [lastRan, setLastRan] = useState<string | null>(null);

  const actions = [
    { value: "new-workspace", label: t("newWorkspace"), shortcut: "mod+n", icon: FolderPlus },
    { value: "invite-member", label: t("inviteMember"), shortcut: "mod+i", icon: UserPlus },
    { value: "theme-tokens", label: t("themeTokens"), shortcut: "mod+t", icon: Palette },
  ];
  const navigation = [
    { value: "agent-guide", label: t("agentGuide"), shortcut: "g", icon: BookOpen },
    { value: "sound-gallery", label: t("soundGallery"), shortcut: "s", icon: AudioLines },
  ];
  const labelByValue = Object.fromEntries(
    [...actions, ...navigation].map((item) => [item.value, item.label]),
  );

  return (
    <BentoCard
      title={t("title")}
      href="/components/command"
      className="lg:col-span-5"
      meta={
        <span className="block max-w-[11rem] truncate font-mono text-[11px] text-muted-foreground">
          {lastRan ? t("ran", { label: lastRan }) : t("ready")}
        </span>
      }
    >
      <div className="fader-well flex flex-1 flex-col justify-center rounded-2xl p-2 sm:p-2.5">
        <Command
          sound
          labels={{ searchPlaceholder: t("placeholder") }}
          onAction={(value) => setLastRan(labelByValue[value] ?? value)}
          className="w-full max-w-none shadow-none"
        >
          <CommandInput />
          <CommandEmpty />
          <CommandList className="max-h-[16.5rem]">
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
    </BentoCard>
  );
}

function PromptBentoCard() {
  const t = useTranslations("Landing.hero.stage.ai");
  const [promptValue, setPromptValue] = useState(t("promptDefault"));
  const [attachments, setAttachments] = useState<PromptAttachment[]>(INITIAL_ATTACHMENTS);
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);

  return (
    <BentoCard
      title={t("title")}
      href="/components/ai-prompt-input"
      meta={
        lastSubmitted ? (
          <span className="block max-w-[14rem] truncate font-mono text-[11px] text-success">
            {t("submittedNote", { text: lastSubmitted })}
          </span>
        ) : attachments.length < INITIAL_ATTACHMENTS.length ? (
          <button
            type="button"
            onClick={() => setAttachments(INITIAL_ATTACHMENTS)}
            className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-background/80 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            <RotateCcw aria-hidden="true" className="size-3" />
            <span>{t("restoreChips")}</span>
          </button>
        ) : null
      }
    >
      <div className="fader-well flex flex-1 flex-col justify-center rounded-2xl p-2 sm:p-2.5">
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
          className="max-w-none shadow-none"
        />
      </div>
    </BentoCard>
  );
}

function DockBentoCard() {
  const t = useTranslations("Landing.hero.stage.dock");
  const [activeTool, setActiveTool] = useState("tokens");

  const dockItems: FloatingDockItem[] = [
    {
      id: "select",
      label: t("select"),
      icon: <MousePointer2 className="size-4" />,
      shortcut: "V",
      onSelect: () => setActiveTool("select"),
    },
    {
      id: "inspect",
      label: t("inspect"),
      icon: <ScanSearch className="size-4" />,
      shortcut: "I",
      onSelect: () => setActiveTool("inspect"),
    },
    {
      id: "tokens",
      label: t("tokens"),
      icon: <Palette className="size-4" />,
      shortcut: "T",
      onSelect: () => setActiveTool("tokens"),
    },
    {
      id: "motion",
      label: t("motion"),
      icon: <Gauge className="size-4" />,
      shortcut: "M",
      onSelect: () => setActiveTool("motion"),
    },
    {
      id: "audio",
      label: t("audio"),
      icon: <AudioLines className="size-4" />,
      shortcut: "A",
      onSelect: () => setActiveTool("audio"),
    },
    {
      id: "export",
      label: t("export"),
      icon: <Share className="size-4" />,
      shortcut: "E",
      onSelect: () => setActiveTool("export"),
    },
  ];

  const activeLabel = dockItems.find((item) => item.id === activeTool)?.label ?? t("tokens");

  return (
    <BentoCard
      title={t("title")}
      href="/components/floating-dock"
      meta={
        <span className="font-mono text-[11px] text-[var(--home-accent-ink)]">
          {t("active", { label: activeLabel })}
        </span>
      }
    >
      <div className="fader-well flex flex-1 items-center justify-center rounded-2xl px-3 py-3">
        <FloatingDock
          items={dockItems}
          activeId={activeTool}
          sound
          aria-label={t("label")}
        />
      </div>
    </BentoCard>
  );
}

function OtpBentoCard() {
  const t = useTranslations("Landing.hero.stage.otp");
  const [code, setCode] = useState("482");
  const complete = code.length === 6;

  return (
    <BentoCard
      title={t("title")}
      href="/components/otp-input"
      className="lg:col-span-4"
      meta={
        <span
          className={cn(
            "font-mono text-[11px] tabular-nums transition-colors",
            complete ? "font-medium text-success" : "text-muted-foreground",
          )}
        >
          {complete ? t("verified") : t("progress", { filled: code.length })}
        </span>
      }
    >
      <div className="fader-well flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl px-4 py-4">
        <Field name="hero-verification-code" className="items-center">
          <FieldLabel className="sr-only">{t("label")}</FieldLabel>
          <OTPInput
            maxLength={6}
            value={code}
            onValueChange={(next) => setCode(next)}
            sound
          >
            <OTPInputGroup>
              <OTPInputSlot index={0} />
              <OTPInputSlot index={1} />
              <OTPInputSlot index={2} />
            </OTPInputGroup>
            <OTPInputSeparator />
            <OTPInputGroup>
              <OTPInputSlot index={3} />
              <OTPInputSlot index={4} />
              <OTPInputSlot index={5} />
            </OTPInputGroup>
          </OTPInput>
        </Field>
        <p className="text-center text-xs text-muted-foreground">{t("hint")}</p>
      </div>
    </BentoCard>
  );
}

function ShortcutBentoCard() {
  const t = useTranslations("Landing.hero.stage.shortcut");
  const [chord, setChord] = useState<ShortcutChord>(["Meta", "K"]);

  return (
    <BentoCard
      title={t("title")}
      href="/micro-interactions/shortcut-recorder"
      className="lg:col-span-4"
      meta={<span className="font-mono text-[11px] text-muted-foreground">{t("hint")}</span>}
    >
      <div className="fader-well flex flex-1 flex-col justify-center rounded-2xl px-4 py-4">
        <ShortcutRecorder
          label={t("label")}
          value={chord}
          onValueChange={setChord}
          sound
          className="max-w-none"
        />
      </div>
    </BentoCard>
  );
}

function SelectMorphBentoCard() {
  const t = useTranslations("Landing.hero.stage.selectMorph");
  const [preset, setPreset] = useState("popup-spring");

  const items: ListData = [
    { value: "spring-press", label: t("springPress") },
    { value: "spring-layout", label: t("springLayout") },
    { value: "popup-spring", label: t("popupSpring") },
    { type: "separator" },
    {
      type: "group",
      label: t("curvesGroup"),
      items: [{ value: "ease-out", label: t("easeOut") }],
    },
  ];

  return (
    <BentoCard
      title={t("title")}
      href="/components/select"
      className="lg:col-span-4"
      meta={<span className="font-mono text-[11px] text-muted-foreground">{t("hint")}</span>}
    >
      <div className="fader-well flex flex-1 flex-col justify-center gap-2.5 rounded-2xl px-4 py-4">
        <Field name="hero-motion-preset" className="w-full">
          <FieldLabel className="text-xs font-medium text-muted-foreground">
            {t("presetLabel")}
          </FieldLabel>
          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <div className="min-w-0 flex-1">
              <Select
                items={items}
                value={preset}
                onValueChange={(next) => {
                  if (typeof next === "string") setPreset(next);
                }}
                sound
                placeholder={t("presetPlaceholder")}
              >
                <SelectTrigger className="min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="spring-press">{t("springPress")}</SelectItem>
                  <SelectItem value="spring-layout">{t("springLayout")}</SelectItem>
                  <SelectItem value="popup-spring">{t("popupSpring")}</SelectItem>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectGroupLabel>{t("curvesGroup")}</SelectGroupLabel>
                    <SelectItem value="ease-out">{t("easeOut")}</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Fixed-width slot so MorphButton's spring width morph never pushes Select. */}
            <div className="flex w-[6.75rem] shrink-0 justify-end">
              <MorphButton
                sound
                labels={{
                  action: t("apply"),
                  loading: t("applying"),
                  success: t("applied"),
                }}
                onAction={() => wait(750)}
              />
            </div>
          </div>
        </Field>
      </div>
    </BentoCard>
  );
}

/**
 * Dominant hero showcase: an open, zero-tab bento of 7 real Fader UI primitives
 * visible and playable immediately on load, with zero layout jumps.
 */
export function HeroStage() {
  const t = useTranslations("Landing.hero.stage");

  return (
    <section
      aria-label={t("regionLabel")}
      className="relative mx-auto mt-8 w-full sm:mt-10"
    >
      {/* Calibrated fader tick scale crowning the showcase */}
      <div aria-hidden="true" className="fader-ticks mx-auto mb-3.5 max-w-[44rem]" />

      {/* Quiet studio calibration bar with slow-motion toggle */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full bg-[var(--home-accent)]"
          />
          <span>{t("liveCaption")}</span>
        </p>
        <SpeedQuickToggle className="bg-card/85" />
      </div>

      {/* Open asymmetric bento: every primitive visible at once, right-sized to its contents */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CommandBentoCard />

        <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          <PromptBentoCard />
          <DockBentoCard />
        </div>

        <OtpBentoCard />
        <ShortcutBentoCard />
        <SelectMorphBentoCard />
      </div>
    </section>
  );
}
