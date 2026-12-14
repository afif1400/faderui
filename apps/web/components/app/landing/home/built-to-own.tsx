"use client";

import { ArrowUpRight, Check, RotateCcw } from "lucide-react";
import { cubicBezier } from "motion";
import { useInView } from "motion/react";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedSlider, SpeedValue } from "@/components/app/chrome/speed-control";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { EASE_OUT, EASE_OUT_CSS, POPUP_EXIT_MS, POPUP_SPRING, SPRING_GLIDE } from "@/lib/ease";
import { springCss } from "@/lib/motion-css";
import { Link } from "@/lib/navigation";
import { useSiteSpeed } from "@/lib/site-speed";
import { cn } from "@/lib/utils";
import { InstallLine } from "./install-line";
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";
import { useReducedMotionAfterHydration } from "./use-reduced-motion";

const EXAMPLE_FILES = [
  { dir: "components/ui/", file: "slider.tsx" },
  { dir: "lib/", file: "ease.ts" },
  { dir: "lib/", file: "utils.ts" },
];

type ThemePreset = {
  id: "mono" | "copper" | "cobalt" | "emerald";
  swatch: string;
  cssValue: string;
  accent?: string;
  accentFg?: string;
};

const THEME_PRESETS: readonly ThemePreset[] = [
  { id: "mono", swatch: "var(--foreground)", cssValue: "#fafafa" },
  { id: "copper", swatch: "#e57636", cssValue: "#e57636", accent: "#e57636", accentFg: "#ffffff" },
  { id: "cobalt", swatch: "#3b82f6", cssValue: "#3b82f6", accent: "#3b82f6", accentFg: "#ffffff" },
  { id: "emerald", swatch: "#10b981", cssValue: "#10b981", accent: "#10b981", accentFg: "#042f1a" },
];

type MiniCurve = {
  key: "popup" | "glide" | "exit";
  samples: number[];
  easing: string;
  ms: number;
  opacity: number;
};

function springSamples(easing: string) {
  return easing
    .slice("linear(".length, -1)
    .split(",")
    .map((value) => Number(value));
}

function bezierSamples(points: readonly [number, number, number, number], count = 32) {
  const ease = cubicBezier(...points);
  return Array.from({ length: count + 1 }, (_, index) => ease(index / count));
}

const POPUP = springCss(POPUP_SPRING);
const GLIDE = springCss(SPRING_GLIDE);

const MINI_CURVES: MiniCurve[] = [
  { key: "popup", samples: springSamples(POPUP.easing), easing: POPUP.easing, ms: POPUP.ms, opacity: 0.96 },
  { key: "glide", samples: springSamples(GLIDE.easing), easing: GLIDE.easing, ms: GLIDE.ms, opacity: 0.7 },
  { key: "exit", samples: bezierSamples(EASE_OUT), easing: EASE_OUT_CSS, ms: POPUP_EXIT_MS, opacity: 0.44 },
];

function miniPath(samples: number[]) {
  const w = 64;
  const h = 28;
  const pad = 4;
  const last = samples.length - 1;
  return samples
    .map((value, index) => {
      const x = (index / last) * w;
      const y = h - pad - value * (h - 2 * pad);
      return `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="whitespace-nowrap rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.86em] text-foreground">
      {children}
    </code>
  );
}

function KeyCap({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-border-strong/80 bg-surface-2 px-1.5 font-mono text-[10.5px] text-foreground">
      {children}
    </kbd>
  );
}

function OwnershipAndTokensPanel() {
  const t = useTranslations("Landing.own.cli");
  const [preset, setPreset] = useState<ThemePreset>(THEME_PRESETS[1]);
  const [alertsOn, setAlertsOn] = useState(true);

  const tokenStyle: CSSProperties | undefined = preset.accent
    ? ({
        "--fader-accent": preset.accent,
        "--fader-accent-foreground": preset.accentFg ?? "#ffffff",
      } as CSSProperties)
    : undefined;

  return (
    <div className="fader-chassis flex min-w-0 flex-col justify-between rounded-[22px] p-5 sm:p-7 lg:col-span-6">
      <div>
        <h3 className="font-sans text-[17px] font-semibold tracking-[-0.025em] text-foreground">
          {t("title")}
        </h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{t("body")}</p>

        <div className="fader-well mt-5 flex flex-col gap-3 rounded-2xl p-3.5 sm:p-4">
          <InstallLine
            slug="slider"
            copyAriaLabel={t("copyInstall")}
            className="h-10 w-full rounded-xl bg-card text-xs"
          />

          <div className="rounded-xl border border-border/80 bg-card/70 px-3.5 py-3 font-mono text-[11.5px] leading-[1.95] text-muted-foreground">
            {EXAMPLE_FILES.map(({ dir, file }) => (
              <p key={dir + file} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  {dir}
                  <span className="text-foreground">{file}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-success">
                  <Check aria-hidden="true" className="size-3" strokeWidth={2.5} />
                  {t("added")}
                </span>
              </p>
            ))}
          </div>
        </div>

        {/* Interactive scoped CSS accent preview */}
        <div
          style={tokenStyle}
          className="fader-well-muted mt-4 flex flex-col gap-3.5 rounded-2xl p-3.5 sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <code className="font-mono text-[11.5px] text-muted-foreground">
              <span className="text-foreground">--fader-accent</span>
              {`: ${preset.cssValue};`}
            </code>
            <div className="flex items-center gap-2.5">
              <Label htmlFor="own-token-switch" className="text-xs text-muted-foreground">
                {t("sampleLabel")}
              </Label>
              <Switch
                id="own-token-switch"
                aria-label={t("sampleLabel")}
                size="sm"
                sound
                checked={alertsOn}
                onCheckedChange={setAlertsOn}
              />
            </div>
          </div>

          <SegmentedControl
            size="sm"
            sound
            aria-label={t("tokenLabel")}
            value={preset.id}
            onValueChange={(next) => {
              const found = THEME_PRESETS.find((item) => item.id === next);
              if (found) setPreset(found);
            }}
            className="flex w-full rounded-lg p-0.5"
          >
            {THEME_PRESETS.map((item) => (
              <SegmentedControlItem
                key={item.id}
                value={item.id}
                className="h-7 flex-1 gap-1.5 px-1.5 text-[11px]"
              >
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.swatch }}
                />
                <span>{t(`presets.${item.id}`)}</span>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-border/75 pt-4 text-xs font-medium text-muted-foreground">
        <Link
          href="/docs/getting-started"
          className="inline-flex items-center gap-1 text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span>{t("docs")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
        <Link
          href="/themes"
          className="inline-flex items-center gap-1 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span>{t("themes")}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

function MotionLanguagePanel() {
  const t = useTranslations("Landing.own.motion");
  const reduce = useReducedMotionAfterHydration();
  const speed = useSiteSpeed();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const [run, setRun] = useState(0);
  const atEnd = reduce || (inView && run % 2 === 0);

  const replayCurves = () => {
    setRun((v) => v + 1);
    requestAnimationFrame(() => requestAnimationFrame(() => setRun((v) => v + 1)));
  };

  return (
    <div
      ref={ref}
      className="fader-chassis flex min-w-0 flex-col justify-between rounded-[22px] p-5 sm:p-7 lg:col-span-6"
    >
      <div>
        <h3 className="font-sans text-[17px] font-semibold tracking-[-0.025em] text-foreground">
          {t("title")}
        </h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
          {t.rich("body", { code: (chunks) => <InlineCode>{chunks}</InlineCode> })}
        </p>

        {/* Illuminated curve tracks */}
        <ul className="fader-well mt-5 divide-y divide-border/75 rounded-2xl">
          {MINI_CURVES.map((curve, idx) => (
            <li
              key={curve.key}
              className="grid grid-cols-[4rem_minmax(0,1fr)_5.5rem] items-center gap-3.5 px-4 py-3.5 sm:grid-cols-[4.5rem_minmax(0,1fr)_6.25rem]"
            >
              <svg
                viewBox="0 0 64 28"
                aria-hidden="true"
                className="h-6 w-14 shrink-0 overflow-visible"
              >
                <path
                  d={miniPath(curve.samples)}
                  fill="none"
                  stroke={idx === 0 ? "var(--home-accent)" : "currentColor"}
                  strokeOpacity={idx === 0 ? 1 : curve.opacity}
                  strokeWidth={1.85}
                  strokeLinecap="round"
                />
              </svg>

              <div
                aria-hidden="true"
                className="@container relative h-6 overflow-hidden rounded-lg border border-border/80 bg-card/90"
              >
                <i
                  className={cn(
                    "absolute top-[4px] left-[4px] size-3.5 rounded-[4px]",
                    idx === 0 ? "bg-[var(--home-accent)]" : "bg-foreground",
                  )}
                  style={
                    {
                      opacity: idx === 0 ? 1 : curve.opacity,
                      translate: atEnd ? "calc(100cqw - 22px) 0" : "0 0",
                      transitionProperty: "translate",
                      transitionDuration: atEnd ? `${curve.ms / speed}ms` : "0ms",
                      transitionTimingFunction: curve.easing,
                    } as CSSProperties
                  }
                />
              </div>

              <div className="text-right">
                <span className="block text-[11.5px] font-medium text-foreground">
                  {t(curve.key)}
                </span>
                <span className="block font-mono text-[10.5px] text-muted-foreground tabular-nums">
                  {Math.round(curve.ms / speed)}ms
                </span>
              </div>
            </li>
          ))}
        </ul>

        {/* Tactile global Speed fader right inside the bench */}
        {reduce ? null : (
          <div className="fader-well-muted mt-4 rounded-2xl px-4 py-3.5">
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                {t("speedLabel")}
              </span>
              <SpeedValue className="h-6 min-w-12 rounded-md text-xs" />
            </div>
            <SpeedSlider large />
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/75 pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          {t.rich("keys", { kbd: (chunks) => <KeyCap>{chunks}</KeyCap> })}
        </span>

        <div className="flex items-center gap-2.5">
          {reduce ? null : (
            <Button
              variant="outline"
              size="sm"
              sound
              onClick={replayCurves}
              className="h-8 gap-1.5 bg-background/80 px-2.5 text-xs"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>{t("replay")}</span>
            </Button>
          )}
          <Link
            href="/playground"
            className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("playground")}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Section 5: two spacious instrument panels covering one-command source ownership,
 * scoped CSS accent tokens, and shared spring physics paired with the live Speed fader.
 */
export function BuiltToOwn() {
  const t = useTranslations("Landing.own");

  return (
    <section aria-labelledby="own-heading" className={cn(WRAP, SECTION_GAP, "scroll-mt-20")}>
      <SectionHeading id="own-heading" eyebrow={t("eyebrow")} title={t("title")}>
        {t("body")}
      </SectionHeading>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <OwnershipAndTokensPanel />
        <MotionLanguagePanel />
      </div>
    </section>
  );
}
