"use client";

import { useTheme } from "next-themes";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { CopyButton } from "@/components/micro/copy-button";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ThemeBoard } from "./theme-board";
import {
  COLOR_SWATCH,
  DEFAULT_THEME,
  parseTheme,
  previewCss,
  THEME_BASES,
  THEME_COLORS,
  type ThemeChoice,
  themeCss,
  themeQuery,
} from "./theme-builder";

const STYLE_ID = "faderui-theme-preview";

/**
 * Pick a color and a base gray; the whole page wears the theme while you
 * choose, so menus, toasts and the header show it too. The choice lives in
 * the URL to share, and the CSS below is ready for globals.css.
 */
export function ThemeStudio() {
  const t = useTranslations("Pages.themes");
  const [choice, setChoice] = useState<ThemeChoice>(DEFAULT_THEME);
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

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

  return (
    <div className="site-wrap pt-8 pb-20 sm:pt-14 sm:pb-28">
      <header>
        <h1 className="text-balance font-sans text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-foreground">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-[44em] text-pretty text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">
          {t("intro")}
        </p>
      </header>

      <div className="mt-10 grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20">
          <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-col gap-2.5">
              <h2 className="text-sm font-medium text-foreground">{t("color")}</h2>
              <div className="grid grid-cols-9 gap-1">
                {THEME_COLORS.map((color) => {
                  const selected = choice.color === color;
                  return (
                    <SiteTooltip key={color} content={t(`colors.${color}`)} side="bottom">
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-label={t(`colors.${color}`)}
                        onClick={() => setChoice((current) => ({ ...current, color }))}
                        className={cn(
                          "inline-flex size-7 items-center justify-center rounded-full outline-none transition-shadow duration-150",
                          "focus-visible:ring-2 focus-visible:ring-ring",
                          selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : "hover:ring-2 hover:ring-border-strong",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="size-5 rounded-full border border-border"
                          style={{ background: COLOR_SWATCH[color] }}
                        />
                      </button>
                    </SiteTooltip>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <h2 className="text-sm font-medium text-foreground">{t("base")}</h2>
              <Tabs
                value={choice.base}
                onValueChange={(base) => {
                  if (base) setChoice((current) => ({ ...current, base: base as ThemeChoice["base"] }));
                }}
              >
                <TabsList aria-label={t("base")}>
                  {THEME_BASES.map((base) => (
                    <TabsTab key={base} value={base}>
                      {t(`bases.${base}`)}
                    </TabsTab>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            <div className="flex flex-col gap-2.5">
              <h2 className="text-sm font-medium text-foreground">{t("mode")}</h2>
              <Tabs value={mode} onValueChange={(next) => next && setTheme(next)}>
                <TabsList aria-label={t("mode")}>
                  <TabsTab value="light">{t("modes.light")}</TabsTab>
                  <TabsTab value="dark">{t("modes.dark")}</TabsTab>
                </TabsList>
              </Tabs>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <CopyButton
                size="sm"
                value={shareUrl}
                labels={{ copy: t("copyLink"), copied: t("linkCopied") }}
              >
                {t("copyLink")}
              </CopyButton>
              <button
                type="button"
                onClick={() => setChoice(DEFAULT_THEME)}
                disabled={choice.color === DEFAULT_THEME.color && choice.base === DEFAULT_THEME.base}
                className="inline-flex h-8 items-center rounded-full border border-border px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:border-transparent disabled:text-ink-3"
              >
                {t("reset")}
              </button>
            </div>
          </section>

          <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
              <h2 className="text-sm font-medium text-foreground">{t("css")}</h2>
              <CopyButton
                size="sm"
                value={css}
                labels={{ copy: t("copyCss"), copied: t("cssCopied") }}
              >
                {t("copyCss")}
              </CopyButton>
            </div>
            <pre className="mx-3 mb-2 max-h-72 overflow-x-auto overflow-y-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-5 text-muted-foreground">
              {css}
            </pre>
            <p className="px-4 pb-3.5 text-xs text-ink-3">{t("cssHint")}</p>
          </section>
        </aside>

        <ThemeBoard />
      </div>
    </div>
  );
}
