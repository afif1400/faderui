"use client";

import { ArrowUpRight, Check, RotateCcw } from "lucide-react";
import { cubicBezier } from "motion";
import { useInView } from "motion/react";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { useTranslations } from "use-intl";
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
  { key: "popup", samples: springSamples(POPUP.easing), easing: POPUP.easing, ms: POPUP.ms, opacity: 0.95 },
  { key: "glide", samples: springSamples(GLIDE.easing), easing: GLIDE.easing, ms: GLIDE.ms, opacity: 0.62 },
  { key: "exit", samples: bezierSamples(EASE_OUT), easing: EASE_OUT_CSS, ms: POPUP_EXIT_MS, opacity: 0.36 },
];

function miniPath(samples: number[]) {
  const w = 52;
  const h = 24;
  const pad = 3;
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
    <kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-border bg-surface-2 px-1.5 font-mono text-[10.5px] text-foreground">
      {children}
    </kbd>
  );
}

function MotionProofCard() {
  const t = useTranslations("Landing.own.motion");
  const reduce = useReducedMotionAfterHydration();
  const speed = useSiteSpeed();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [run, setRun] = useState(0);
  const atEnd = reduce || (inView && run % 2 === 0);

  return (
    <div ref={ref} className="flex flex-col justify-between bg-background p-6">
      <div>
        <h3 className="font-sans text-[15.5px] font-semibold tracking-[-0.02em] text-foreground">
          {t("title")}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {t.rich("body", { code: (chunks) => <InlineCode>{chunks}</InlineCode> })}
        </p>

        <ul className="mt-5 divide-y divide-border rounded-xl border border-border bg-card">
          {MINI_CURVES.map((curve) => (
            <li key={curve.key} className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-3 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 52 24" aria-hidden="true" className="h-5 w-11 shrink-0 overflow-visible">
                  <path
                    d={miniPath(curve.samples)}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={curve.opacity}
                    strokeWidth={1.75}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div
                aria-hidden="true"
                className="@container relative h-5 overflow-hidden rounded-md border border-border bg-background"
              >
                <i
                  className="absolute top-[3px] left-[3px] size-3 rounded-[4px] bg-foreground"
                  style={
                    {
                      opacity: curve.opacity,
                      translate: atEnd ? "calc(100cqw - 18px) 0" : "0 0",
                      transitionProperty: "translate",
                      transitionDuration: atEnd ? `${curve.ms / speed}ms` : "0ms",
                      transitionTimingFunction: curve.easing,
                    } as CSSProperties
                  }
                />
              </div>
              <span className="text-right font-mono text-[11px] text-ink-3">
                {t(curve.key)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          {t.rich("keys", { kbd: (chunks) => <KeyCap>{chunks}</KeyCap> })}
        </span>
        <div className="flex items-center gap-2">
          {reduce ? null : (
            <button
              type="button"
              onClick={() => {
                setRun((v) => v + 1);
                requestAnimationFrame(() => requestAnimationFrame(() => setRun((v) => v + 1)));
              }}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-2 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>{t("replay")}</span>
            </button>
          )}
          <Link
            href="/playground"
            className="inline-flex items-center gap-0.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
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
 * Section 4: compact 3-column flush-hairline proof strip covering copy-paste
 * CLI ownership, restrained shared curves, and zero-asset audio/tokens.
 */
export function BuiltToOwn() {
  const t = useTranslations("Landing.own");

  return (
    <section aria-labelledby="own-heading" className={cn(WRAP, SECTION_GAP, "scroll-mt-20")}>
      <SectionHeading id="own-heading" title={t("title")}>
        {t("body")}
      </SectionHeading>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-3">
        {/* Card 1: One-command CLI source */}
        <div className="flex flex-col justify-between bg-background p-6">
          <div>
            <h3 className="font-sans text-[15.5px] font-semibold tracking-[-0.02em] text-foreground">
              {t("cli.title")}
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
              {t("cli.body")}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <InstallLine
                slug="slider"
                copyAriaLabel={t("cli.copyInstall")}
                className="h-10 w-full rounded-lg bg-card text-xs"
              />
              <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] leading-[1.9] text-ink-3">
                {EXAMPLE_FILES.map(({ dir, file }) => (
                  <p key={dir + file} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {dir}
                      <span className="text-foreground">{file}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-success">
                      <Check aria-hidden="true" className="size-3" strokeWidth={2.5} />
                      {t("cli.added")}
                    </span>
                  </p>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-5 font-mono text-[11.5px] text-ink-3">{t("cli.footer")}</p>
        </div>

        {/* Card 2: Restrained, consistent motion */}
        <MotionProofCard />

        {/* Card 3: Zero-asset audio & safe CSS tokens */}
        <div className="flex flex-col justify-between bg-background p-6">
          <div>
            <h3 className="font-sans text-[15.5px] font-semibold tracking-[-0.02em] text-foreground">
              {t("tokens.title")}
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
              {t.rich("tokens.body", { code: (chunks) => <InlineCode>{chunks}</InlineCode> })}
            </p>

            <div className="mt-5 flex flex-col gap-2 font-mono text-[11.5px] leading-[1.7] text-muted-foreground">
              <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
                <p className="text-ink-3">{"/* globals.css */"}</p>
                <p>
                  <span className="text-foreground">--fader-accent</span>: #3b82f6;
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
                <p className="text-ink-3">{"// Zero .mp3 or .wav files"}</p>
                <p>
                  <span className="text-foreground">{"<Switch sound />"}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-4 text-xs font-medium text-muted-foreground">
            <Link
              href="/docs/getting-started"
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <span>{t("tokens.docs")}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link
              href="/themes"
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <span>{t("tokens.themes")}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
