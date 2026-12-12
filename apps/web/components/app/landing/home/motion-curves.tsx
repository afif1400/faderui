"use client";

import { ArrowUpRight } from "lucide-react";
import { cubicBezier } from "motion";
import { useInView } from "motion/react";
import { type CSSProperties, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import {
  ACCORDION_SPRING,
  EASE_OUT,
  EASE_OUT_CSS,
  POPUP_EXIT_MS,
  POPUP_SPRING,
  SPRING_GLIDE,
} from "@/lib/ease";
import { springCss } from "@/lib/motion-css";
import { Link } from "@/lib/navigation";
import { useSiteSpeed } from "@/lib/site-speed";
import { cn } from "@/lib/utils";
import { SECTION_GAP, WRAP } from "./section-heading";
import { useReducedMotionAfterHydration } from "./use-reduced-motion";

/** A curve: its sampled progress (0 to 1 over time), its CSS easing and how long it runs. */
type Curve = { key: "popup" | "glide" | "accordion" | "exit"; color: string; samples: number[]; easing: string; ms: number };

/** The values a spring's CSS `linear()` form steps through. */
function springSamples(easing: string) {
  return easing
    .slice("linear(".length, -1)
    .split(",")
    .map((value) => Number(value));
}

function bezierSamples(points: readonly [number, number, number, number], count = 40) {
  const ease = cubicBezier(...points);
  return Array.from({ length: count + 1 }, (_, index) => ease(index / count));
}

function springCurve(key: Curve["key"], color: string, token: Parameters<typeof springCss>[0]): Curve {
  const { easing, ms } = springCss(token);
  return { key, color, samples: springSamples(easing), easing, ms };
}

/** The four curves, from the tokens in lib/ease.ts through their CSS forms in lib/motion-css.ts. */
const CURVES: Curve[] = [
  springCurve("popup", "var(--accent)", POPUP_SPRING),
  springCurve("glide", "var(--sky)", SPRING_GLIDE),
  springCurve("accordion", "var(--success)", ACCORDION_SPRING),
  { key: "exit", color: "var(--foreground)", samples: bezierSamples(EASE_OUT), easing: EASE_OUT_CSS, ms: POPUP_EXIT_MS },
];

const W = 92;
const H = 56;
/** Room above the top line for a spring that overshoots. */
const PAD = 6;

function curvePath(samples: number[]) {
  const last = samples.length - 1;
  return samples
    .map((value, index) => {
      const x = (index / last) * W;
      const y = H - PAD - value * (H - 2 * PAD);
      return `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

const STROBE_T = [0.1, 0.22, 0.36, 0.5, 0.66, 0.82] as const;

function sampleAt(samples: number[], t: number) {
  const scaled = t * (samples.length - 1);
  const low = Math.floor(scaled);
  const high = Math.min(samples.length - 1, low + 1);
  const frac = scaled - low;
  return samples[low] + (samples[high] - samples[low]) * frac;
}

function curveAreaPath(samples: number[]) {
  return `${curvePath(samples)} L${W} ${H - PAD} L0 ${H - PAD} Z`;
}

/**
 * "One motion language": the four real curves drawn from their tokens, each
 * with a dot that runs along a track on that curve, at the site's Speed. They
 * run when the panel comes into view and on "Run them again".
 */
export function MotionCurves() {
  const t = useTranslations("Landing.motion");
  const reduce = useReducedMotionAfterHydration();
  const speed = useSiteSpeed();
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.5 });
  // Each run flips the dots to the far end and back to the start.
  const [run, setRun] = useState(0);
  const atEnd = reduce || (inView && run % 2 === 0);

  return (
    <section id="motion" aria-labelledby="motion-heading" className={cn(WRAP, SECTION_GAP, "scroll-mt-20")}>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
        <div className="flex flex-col">
          <h2
            id="motion-heading"
            className="text-balance font-display text-[clamp(1.75rem,2.9vw,2.45rem)] leading-[1.06] tracking-[-0.025em] [font-variation-settings:'wdth'_102,'wght'_560]"
          >
            {t("title")}
          </h2>
          <p className="mt-3 max-w-[34ch] text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">
            {t.rich("body", { code: (chunks) => <Code>{chunks}</Code> })}
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-2 text-xs text-ink-3">
            {t.rich("keys", { kbd: (chunks) => <Kbd>{chunks}</Kbd> })}
          </p>
        </div>

        <div ref={panelRef} className="overflow-hidden rounded-2xl border border-border bg-card">
          <ul>
            {CURVES.map((curve) => {
              const scaledMs = Math.round(curve.ms / speed);
              return (
                <li
                  key={curve.key}
                  className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-border px-4 py-4 [grid-template-areas:'svg_name'_'track_track'] sm:grid-cols-[5.75rem_minmax(0,1fr)_12.5rem] sm:gap-5 sm:px-5 sm:[grid-template-areas:'svg_track_name']"
                >
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    aria-hidden="true"
                    className="h-auto w-16 overflow-visible [grid-area:svg] sm:w-[5.75rem]"
                  >
                    <path
                      d={`M0 ${H - PAD} H${W}`}
                      fill="none"
                      stroke="var(--border)"
                      strokeWidth={1}
                    />
                    <path
                      d={`M0 ${PAD} H${W}`}
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeDasharray="2 3"
                      strokeWidth={1}
                    />
                    <path
                      d={curveAreaPath(curve.samples)}
                      fill={curve.color}
                      fillOpacity={0.14}
                    />
                    <path
                      d={curvePath(curve.samples)}
                      fill="none"
                      stroke={curve.color}
                      strokeWidth={2.25}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div
                    aria-hidden="true"
                    className="@container relative h-10 overflow-hidden rounded-xl border border-border bg-background [background-image:repeating-linear-gradient(90deg,transparent_0,transparent_calc(25%-1px),var(--border)_calc(25%-1px),var(--border)_25%)] [grid-area:track]"
                  >
                    {STROBE_T.map((tStep, idx) => {
                      const progress = Math.min(1.01, Math.max(0, sampleAt(curve.samples, tStep)));
                      return (
                        <span
                          key={tStep}
                          className="absolute top-[7px] left-[7px] size-6 rounded-lg"
                          style={{
                            background: curve.color,
                            opacity: 0.06 + idx * 0.038,
                            translate: `calc(${progress.toFixed(4)} * (100cqw - 38px)) 0`,
                          }}
                        />
                      );
                    })}
                    <i
                      className="absolute top-[7px] left-[7px] size-6 rounded-lg shadow-xs"
                      style={
                        {
                          background: curve.color,
                          // The track is a size container: 100cqw is its inner width.
                          translate: atEnd ? "calc(100cqw - 38px) 0" : "0 0",
                          transitionProperty: "translate",
                          transitionDuration: atEnd ? `${curve.ms / speed}ms` : "0ms",
                          transitionTimingFunction: curve.easing,
                        } as CSSProperties
                      }
                    />
                  </div>
                  <div className="min-w-0 [grid-area:name]">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[14.5px] font-semibold text-foreground">
                        {t(`curves.${curve.key}.name`)}
                      </p>
                      <span className="shrink-0 font-mono text-[11px] text-ink-3 tabular-nums">{scaledMs}ms</span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-ink-3">{t(`curves.${curve.key}.use`)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-background/60 px-5 py-3.5 text-[13.5px] text-ink-3">
            <p>{t.rich("source", { code: (chunks) => <Code>{chunks}</Code> })}</p>
            <div className="flex items-center gap-2">
              <Link
                href="/playground"
                className="inline-flex h-9 items-center gap-1 rounded-[11px] px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>{t("playgroundLink")}</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
              {reduce ? null : (
                <button
                  type="button"
                  onClick={() => {
                    // Back to the start at once, then run on the next frame.
                    setRun((value) => value + 1);
                    requestAnimationFrame(() => requestAnimationFrame(() => setRun((value) => value + 1)));
                  }}
                  className="inline-flex h-9 cursor-pointer items-center rounded-[11px] border border-border-strong bg-surface-2 px-3.5 text-[13.5px] font-semibold text-foreground transition-colors hover:border-fader-accent/60 hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {t("again")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md border border-border bg-surface-2 px-1.5 py-px font-mono text-[0.86em] text-foreground">
      {children}
    </code>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid h-[22px] min-w-[22px] place-items-center rounded-md border border-b-2 border-border bg-surface-2 px-1.5 font-mono text-[11px] text-foreground">
      {children}
    </kbd>
  );
}
