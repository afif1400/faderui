"use client";

import { ChevronDown } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { CODE_SURFACE } from "@/components/app/docs/code-block";
import { SheetRow } from "@/components/app/docs/sheet-row";
import { Sheet } from "@/components/app/library/gallery";
import { PageTitle } from "@/components/app/page-title";
import { CopyButton } from "@/components/micro/copy-button";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { findComponent } from "@/lib/registry";
import { cn } from "@/lib/utils";
import {
  COLOR_SWATCH,
  DEFAULT_THEME,
  parseTheme,
  previewCss,
  THEME_BASES,
  THEME_COLORS,
  type ThemeBase,
  type ThemeChoice,
  themeCss,
  themeQuery,
} from "./theme-builder";

const STYLE_ID = "faderui-theme-preview";

/** The components that show a color and a gray the best. */
const SHOWN = [
  "button", "calendar", "slider", "checkbox", "tabs", "alert",
  "badge", "stat-card", "chat-message", "segmented-control", "progress", "rating",
].flatMap((slug) => findComponent("components", slug) ?? []);

/** Every control here is 36 px high, and its name stands level with it. */
const ROW = "py-3.5 md:[&>h2]:leading-9";

/**
 * Pick a color and a base gray; the whole page wears the theme while you
 * choose, so menus, toasts and the header show it too. The choice lives in
 * the URL to share, and the CSS is ready for globals.css.
 */
export function ThemeStudio() {
  const t = useTranslations("Pages.themes");
  const [choice, setChoice] = useState<ThemeChoice>(DEFAULT_THEME);
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showCss, setShowCss] = useState(false);
  const cssId = useId();

  // Read a shared link once. The prerendered page can't know it, so the
  // default renders first and the link's theme follows on mount.
  useEffect(() => {
    setChoice(parseTheme(new URLSearchParams(window.location.search)));
    setMounted(true);
  }, []);

  // Keep the URL shareable without a navigation.
  useEffect(() => {
    if (!mounted) return;
    const url = `${window.location.pathname}${themeQuery(choice)}`;
    window.history.replaceState(window.history.state, "", url);
  }, [choice, mounted]);

  // Theme the whole page, and hand it back on the way out.
  useEffect(() => {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.head.append(style);
    }
    style.textContent = previewCss(choice);
  }, [choice]);
  useEffect(() => () => document.getElementById(STYLE_ID)?.remove(), []);

  const css = useMemo(
    () =>
      themeCss(
        choice,
        t("exportTitle", { color: t(`colors.${choice.color}`), base: t(`bases.${choice.base}`) }),
      ),
    [choice, t],
  );
  const mode = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const shareUrl = mounted
    ? `${window.location.origin}${window.location.pathname}${themeQuery(choice)}`
    : "";
  const untouched = choice.color === DEFAULT_THEME.color && choice.base === DEFAULT_THEME.base;

  return (
    <>
      <PageTitle title={t("title")} line={t("intro")} />

      <div className="mt-10">
        <SheetRow label={t("color")} className={ROW}>
          <div className="-mx-1.5 grid max-w-96 grid-cols-9">
            {THEME_COLORS.map((color) => {
              const selected = choice.color === color;
              return (
                <SiteTooltip key={color} content={t(`colors.${color}`)} side="bottom">
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-label={t(`colors.${color}`)}
                    onClick={() => setChoice((current) => ({ ...current, color }))}
                    className="grid aspect-square w-full max-w-9 cursor-pointer place-items-center rounded-full"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-5.5 rounded-full ring-offset-3 ring-offset-background transition-shadow duration-150",
                        selected ? "ring-2 ring-foreground" : "hover:ring-2 hover:ring-border-strong",
                      )}
                      style={{ background: COLOR_SWATCH[color] }}
                    />
                  </button>
                </SiteTooltip>
              );
            })}
          </div>
        </SheetRow>

        <SheetRow label={t("base")} className={ROW}>
          <SegmentedControl<ThemeBase>
            aria-label={t("base")}
            value={choice.base}
            onValueChange={(base) => base && setChoice((current) => ({ ...current, base }))}
          >
            {THEME_BASES.map((base) => (
              <SegmentedControlItem key={base} value={base}>
                {t(`bases.${base}`)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </SheetRow>

        <SheetRow label={t("mode")} className={ROW}>
          <SegmentedControl aria-label={t("mode")} value={mode} onValueChange={(next) => next && setTheme(next)}>
            <SegmentedControlItem value="light">{t("modes.light")}</SegmentedControlItem>
            <SegmentedControlItem value="dark">{t("modes.dark")}</SegmentedControlItem>
          </SegmentedControl>
        </SheetRow>

        <SheetRow label={t("css")} className={ROW}>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
            <CopyButton variant="primary" value={css} labels={{ copy: t("copyCss"), copied: t("cssCopied") }}>
              {t("copyCss")}
            </CopyButton>
            <CopyButton variant="ghost" value={shareUrl} labels={{ copy: t("copyLink"), copied: t("linkCopied") }}>
              {t("copyLink")}
            </CopyButton>
            {/* It keeps the keyboard's place when there is nothing left to undo. */}
            <button
              type="button"
              aria-disabled={untouched}
              onClick={() => setChoice(DEFAULT_THEME)}
              className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-45"
            >
              {t("reset")}
            </button>
          </div>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 text-[14px] text-muted-foreground">
            {t("cssHint")}
            <button
              type="button"
              aria-expanded={showCss}
              aria-controls={showCss ? cssId : undefined}
              onClick={() => setShowCss(!showCss)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm font-medium text-ink-3 transition-colors hover:text-foreground aria-expanded:text-foreground pointer-coarse:h-10"
            >
              {t("showCss")}
              <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-200", showCss && "rotate-180")} />
            </button>
          </p>
          {showCss ? (
            <pre id={cssId} className={cn(CODE_SURFACE, "mt-3 max-h-96 overflow-auto p-5 leading-[1.7]")}>
              {css}
            </pre>
          ) : null}
        </SheetRow>
      </div>

      {/* Real components, unchanged, so this shows exactly what a theme does to them. */}
      <Sheet category="components" items={SHOWN} className="xl:grid-cols-3" />
    </>
  );
}
