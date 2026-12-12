"use client";

import { ArrowUpRight, Volume2 } from "lucide-react";
import { type CSSProperties, useState } from "react";
import { useTranslations } from "use-intl";
import { categoryPath, componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findCategory, INSTALLABLE_COUNT } from "@/lib/registry";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { confirmSound } from "@/lib/sounds/confirm";
import { detentSound } from "@/lib/sounds/detent";
import { notifySound } from "@/lib/sounds/notify";
import { cn } from "@/lib/utils";
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";

type FamilySpec = {
  id: "overlays" | "forms" | "layout" | "micro";
  category: "components" | "micro-interactions";
  count: number;
  featured: string[];
};

const OVERLAY_SLUGS = [
  "dialog",
  "command",
  "drawer",
  "popover",
  "alert-dialog",
  "menu",
  "tooltip",
  "toast",
];

const FORM_SLUGS = [
  "slider",
  "switch",
  "date-picker",
  "combobox",
  "color-picker",
  "otp-input",
  "select",
  "file-input",
];

const LAYOUT_SLUGS = [
  "tabs",
  "accordion",
  "resizable",
  "tree",
  "timeline",
  "waterfall",
  "image-cropper",
  "carousel",
];

const ALL_OVERLAY_SLUGS = new Set([
  "alert-dialog",
  "command",
  "dialog",
  "drawer",
  "hover-card",
  "menu",
  "menubar",
  "navigation-menu",
  "popover",
  "toast",
  "tooltip",
  "trigger-menu",
]);

const ALL_LAYOUT_SLUGS = new Set([
  "accordion",
  "avatar",
  "carousel",
  "collapsible",
  "image-cropper",
  "meter",
  "pagination",
  "progress",
  "resizable",
  "scroll-area",
  "separator",
  "tabs",
  "timeline",
  "toolbar",
  "tree",
  "waterfall",
]);

const MICRO_SLUGS = [
  "hold-to-confirm",
  "rolling-counter",
  "copy-button",
  "bookmark-button",
  "expandable-search",
];

const COMPONENT_ITEMS = findCategory("components")?.components ?? [];
const OVERLAY_COUNT = COMPONENT_ITEMS.filter((item) => ALL_OVERLAY_SLUGS.has(item.slug)).length;
const LAYOUT_COUNT = COMPONENT_ITEMS.filter((item) => ALL_LAYOUT_SLUGS.has(item.slug)).length;
const FORM_COUNT = COMPONENT_ITEMS.length - OVERLAY_COUNT - LAYOUT_COUNT;
const MICRO_COUNT = findCategory("micro-interactions")?.components.length ?? 14;
const SOUND_COUNT = findCategory("sounds")?.components.length ?? 28;

const FAMILIES: FamilySpec[] = [
  { id: "overlays", category: "components", count: OVERLAY_COUNT, featured: OVERLAY_SLUGS },
  { id: "forms", category: "components", count: FORM_COUNT, featured: FORM_SLUGS },
  { id: "layout", category: "components", count: LAYOUT_COUNT, featured: LAYOUT_SLUGS },
  { id: "micro", category: "micro-interactions", count: MICRO_COUNT, featured: MICRO_SLUGS },
];

type ThemePreset = {
  id: "mono" | "copper" | "cobalt" | "emerald";
  swatch: string;
  accent: string;
  accentFg: string;
};

const THEME_PRESETS: ThemePreset[] = [
  { id: "mono", swatch: "var(--foreground)", accent: "var(--foreground)", accentFg: "var(--background)" },
  { id: "copper", swatch: "#d96b38", accent: "#d96b38", accentFg: "#ffffff" },
  { id: "cobalt", swatch: "#3b82f6", accent: "#3b82f6", accentFg: "#ffffff" },
  { id: "emerald", swatch: "#10b981", accent: "#10b981", accentFg: "#052e16" },
];

function resolveItems(category: string, slugs: string[]) {
  const entries = findCategory(category)?.components ?? [];
  return slugs.flatMap((slug) => {
    const found = entries.find((item) => item.slug === slug);
    return found ? [{ slug: found.slug, name: found.name, href: componentPath(category, found.slug) }] : [];
  });
}

function SoundFamilyCell() {
  const t = useTranslations("Landing.families.sounds");
  const [lastPlayed, setLastPlayed] = useState<string>("click");
  const playClick = useSound(clickSound);
  const playDetent = useSound(detentSound);
  const playConfirm = useSound(confirmSound);
  const playNotify = useSound(notifySound);

  const pads = [
    { id: "click", label: t("pads.click"), play: playClick },
    { id: "detent", label: t("pads.detent"), play: playDetent },
    { id: "confirm", label: t("pads.confirm"), play: playConfirm },
    { id: "notify", label: t("pads.notify"), play: playNotify },
  ];

  return (
    <div className="flex flex-col justify-between bg-background p-5 sm:p-6">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-sans text-[15px] font-semibold tracking-[-0.02em] text-foreground">
            {t("title")}
          </h3>
          <span className="font-mono text-xs text-ink-3 tabular-nums">{SOUND_COUNT}</span>
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {t("description")}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-1.5">
          {pads.map((pad) => {
            const active = lastPlayed === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                onClick={() => {
                  setLastPlayed(pad.id);
                  pad.play();
                }}
                className={cn(
                  "press flex h-9 cursor-pointer items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-border-strong bg-surface-2 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                <span>{pad.label}</span>
                <Volume2 aria-hidden="true" className="size-3.5 opacity-65" />
              </button>
            );
          })}
        </div>
      </div>

      <Link
        href={categoryPath("sounds")}
        className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <span>{t("link", { count: SOUND_COUNT })}</span>
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </div>
  );
}

function ThemeFamilyCell() {
  const t = useTranslations("Landing.families.themes");
  const [preset, setPreset] = useState<ThemePreset>(THEME_PRESETS[0]);
  const [enabled, setEnabled] = useState(true);

  return (
    <div className="flex flex-col justify-between bg-background p-5 sm:p-6">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-sans text-[15px] font-semibold tracking-[-0.02em] text-foreground">
            {t("title")}
          </h3>
          <span className="font-mono text-xs text-ink-3">CSS</span>
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {t("description")}
        </p>

        <div
          className="mt-4 rounded-xl border border-border bg-card p-3"
          style={
            {
              "--preview-accent": preset.accent,
              "--preview-accent-fg": preset.accentFg,
            } as CSSProperties
          }
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-foreground">{t("sampleLabel")}</span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={t("sampleLabel")}
              onClick={() => setEnabled((v) => !v)}
              className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-border-strong p-0.5 transition-colors"
              style={{
                backgroundColor: enabled ? "var(--preview-accent)" : "var(--surface-3)",
                borderColor: enabled ? "var(--preview-accent)" : undefined,
              }}
            >
              <span
                className={cn(
                  "block size-3.5 rounded-full transition-transform duration-200",
                  enabled ? "translate-x-4" : "translate-x-0",
                )}
                style={{
                  backgroundColor: enabled ? "var(--preview-accent-fg)" : "var(--muted-foreground)",
                }}
              />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            {THEME_PRESETS.map((item) => {
              const selected = preset.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item)}
                  aria-pressed={selected}
                  className={cn(
                    "inline-flex h-7 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border text-[11px] font-medium transition-colors",
                    selected
                      ? "border-border-strong bg-surface-2 text-foreground"
                      : "border-transparent bg-background/60 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span>{t(`presets.${item.id}`)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Link
        href="/themes"
        className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <span>{t("link")}</span>
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </div>
  );
}

/**
 * Section 2: full 97-item breadth exposed cleanly in one flush hairline
 * 3x2 directory—clickable primitives, live Web Audio sampler, and live Theme
 * Studio token switcher.
 */
export function LibraryFamilies() {
  const t = useTranslations("Landing.families");

  return (
    <section aria-labelledby="families-heading" className={cn(WRAP, SECTION_GAP, "scroll-mt-20")}>
      <SectionHeading
        id="families-heading"
        title={t("title")}
        action={
          <Link
            href="/components"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("browseAll")}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        }
      >
        {t("body", { count: INSTALLABLE_COUNT })}
      </SectionHeading>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
        {FAMILIES.map((family) => {
          const items = resolveItems(family.category, family.featured);
          const remaining = Math.max(0, family.count - items.length);
          return (
            <div
              key={family.id}
              className="flex flex-col justify-between bg-background p-5 sm:p-6"
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-sans text-[15px] font-semibold tracking-[-0.02em] text-foreground">
                    {t(`${family.id}.title`)}
                  </h3>
                  <span className="font-mono text-xs text-ink-3 tabular-nums">{family.count}</span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
                  {t(`${family.id}.description`)}
                </p>

                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {items.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={item.href}
                        prefetch={false}
                        className="inline-flex h-7 items-center rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                  {remaining > 0 ? (
                    <li>
                      <Link
                        href={categoryPath(family.category)}
                        className="inline-flex h-7 items-center gap-0.5 rounded-md border border-transparent px-2 text-xs font-medium text-ink-3 transition-colors hover:text-foreground"
                      >
                        <span>{t("more", { count: remaining })}</span>
                        <ArrowUpRight aria-hidden="true" className="size-3" />
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </div>
            </div>
          );
        })}

        <SoundFamilyCell />
        <ThemeFamilyCell />
      </div>
    </section>
  );
}
