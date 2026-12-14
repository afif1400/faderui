"use client";

import { ArrowUpRight, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { AudioMeter, type AudioMeterVariant } from "@/components/micro/audio-meter";
import { BookmarkButton } from "@/components/micro/bookmark-button";
import { CopyBadge } from "@/components/micro/copy-badge";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";
import { LikeButton } from "@/components/micro/like-button";
import { ScrubNumber } from "@/components/micro/scrub-number";
import { ShareBar } from "@/components/micro/share-bar";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { categoryPath, componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findCategory } from "@/lib/registry";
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
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";
import { useReducedMotionAfterHydration } from "./use-reduced-motion";

const SOUND_COUNT = findCategory("sounds")?.components.length ?? 28;
const MICRO_COUNT = findCategory("micro-interactions")?.components.length ?? 20;

const BAR_SLOTS = ["b0", "b1", "b2", "b3", "b4"] as const;
const PITCH_OPTIONS = [0.8, 1, 1.25] as const;
const REST_LEVEL = 0.36;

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
  peak: number;
  bars: readonly [number, number, number, number, number];
};

const SOUND_PADS: readonly SoundPadSpec[] = [
  { slug: "click", sound: clickSound, peak: 0.78, bars: [4, 13, 7, 10, 5] },
  { slug: "sharp-click", sound: sharpClickSound, peak: 0.88, bars: [3, 15, 5, 8, 3] },
  { slug: "tick", sound: tickSound, peak: 0.68, bars: [4, 9, 4, 6, 3] },
  { slug: "detent", sound: detentSound, peak: 0.74, bars: [5, 8, 13, 6, 4] },
  { slug: "latch", sound: latchSound, peak: 0.84, bars: [6, 12, 5, 11, 4] },
  { slug: "snap", sound: snapSound, peak: 0.86, bars: [3, 14, 8, 5, 4] },
  { slug: "toggle-on", sound: toggleOnSound, peak: 0.76, bars: [4, 7, 10, 14, 7] },
  { slug: "confirm", sound: confirmSound, peak: 0.85, bars: [5, 11, 6, 14, 8] },
  { slug: "success-chime", sound: successChimeSound, peak: 0.92, bars: [5, 9, 13, 15, 10] },
  { slug: "notify", sound: notifySound, peak: 0.75, bars: [4, 10, 14, 8, 5] },
  { slug: "pop-in", sound: popInSound, peak: 0.8, bars: [4, 13, 9, 6, 4] },
  { slug: "whoosh", sound: whooshSound, peak: 0.82, bars: [3, 7, 11, 14, 6] },
];

type PendingAudio = { sound: Sound; pitch?: number };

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

/**
 * Section 2: tactile hardware-style Web Audio sampler and live AudioMeter deck,
 * pairing 12 interactive sound pads with 6 unique tactile micro-interactions.
 */
export function AcousticConsole() {
  const t = useTranslations("Landing.acoustic");
  const tItems = useTranslations("Landing.wall.soundboard.items");
  const reduced = useReducedMotionAfterHydration();
  const { enabled, setEnabled, audition } = useAutoAudition();

  const [pitch, setPitch] = useState<number>(1);
  const [meterVariant, setMeterVariant] = useState<AudioMeterVariant>("bars");
  const [activeSlug, setActiveSlug] = useState<SoundPadSpec["slug"]>("confirm");
  const [meterLevel, setMeterLevel] = useState<number>(REST_LEVEL);
  const [gainTrim, setGainTrim] = useState<number>(0);
  const decayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (decayTimerRef.current) clearInterval(decayTimerRef.current);
    },
    [],
  );

  const impulseMeter = (peak: number) => {
    const adjusted = Math.min(1, Math.max(0.45, peak + gainTrim * 0.025));
    setMeterLevel(adjusted);
    if (reduced) return;
    if (decayTimerRef.current) clearInterval(decayTimerRef.current);
    let current = adjusted;
    decayTimerRef.current = setInterval(() => {
      current = REST_LEVEL + (current - REST_LEVEL) * 0.76;
      if (current - REST_LEVEL < 0.015) {
        setMeterLevel(REST_LEVEL);
        if (decayTimerRef.current) {
          clearInterval(decayTimerRef.current);
          decayTimerRef.current = null;
        }
      } else {
        setMeterLevel(current);
      }
    }, 45);
  };

  const triggerPad = (pad: SoundPadSpec) => {
    setActiveSlug(pad.slug);
    audition(pad.sound, pitch);
    impulseMeter(pad.peak);
  };

  const activeName = tItems(`${activeSlug}.name`);

  return (
    <section
      aria-labelledby="acoustic-heading"
      className={cn(WRAP, SECTION_GAP, "relative scroll-mt-20")}
    >
      <SectionHeading
        id="acoustic-heading"
        eyebrow={t("eyebrow")}
        title={t("title")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={categoryPath("sounds")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>{t("browseSounds", { count: SOUND_COUNT })}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link
              href={categoryPath("micro-interactions")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-transparent px-4 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>{t("browseMicro", { count: MICRO_COUNT })}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        }
      >
        {t("body", { sounds: SOUND_COUNT, micro: MICRO_COUNT })}
      </SectionHeading>

      {/* Dominant visual: sculptural Acoustic Instrument Console */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="fader-acoustic-glow pointer-events-none absolute inset-x-0 -top-24 h-48"
        />

        <div className="fader-chassis relative overflow-hidden rounded-[22px] sm:rounded-[26px]">
          {/* Upper telemetry monitor & live AudioMeter */}
          <div className="flex flex-col gap-4 border-b border-border/80 bg-[var(--home-chassis-bar)] px-4 py-4 sm:px-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{t("meterLabel")}</span>
                <span className="font-mono text-[11px] text-[var(--home-accent-ink)] tabular-nums">
                  {activeName} · {pitch}×
                </span>
              </div>
              <AudioMeter
                level={meterLevel}
                variant={meterVariant}
                segments={32}
                clipAt={0.99}
                aria-label={t("meterLabel")}
                className="max-w-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
              <SegmentedControl
                size="sm"
                sound
                aria-label={t("meterModeLabel")}
                value={meterVariant}
                onValueChange={(next) => {
                  if (next === "bars" || next === "scope") setMeterVariant(next);
                }}
              >
                <SegmentedControlItem value="bars">{t("meterBars")}</SegmentedControlItem>
                <SegmentedControlItem value="scope">{t("meterScope")}</SegmentedControlItem>
              </SegmentedControl>

              <fieldset
                aria-label={t("pitchLabel")}
                className="inline-flex h-8 shrink-0 items-center rounded-full border border-border bg-surface-2 p-px"
              >
                {PITCH_OPTIONS.map((option) => {
                  const selected = pitch === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPitch(option)}
                      className={cn(
                        "inline-flex h-7 cursor-pointer items-center justify-center rounded-full px-3 font-mono text-xs tabular-nums transition-colors",
                        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                        selected
                          ? "bg-card font-medium text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option}×
                    </button>
                  );
                })}
              </fieldset>

              {enabled ? (
                <span className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-background/80 px-3.5 font-mono text-xs text-muted-foreground">
                  <Volume2 aria-hidden="true" className="size-3.5 shrink-0 text-[var(--home-accent)]" />
                  <span className="hidden sm:inline">{t("zeroFiles")}</span>
                  <span className="sm:hidden">Web Audio</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEnabled(true);
                    impulseMeter(0.65);
                  }}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-background/80 px-3.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <VolumeX aria-hidden="true" className="size-3.5" />
                  <span>{t("mutedAction")}</span>
                </button>
              )}
            </div>
          </div>

          {/* Recessed pad bay: 12 tactile Web Audio trigger pads */}
          <div className="p-4 sm:p-6">
            <div className="fader-well grid grid-cols-2 gap-2.5 rounded-2xl p-3 sm:grid-cols-3 sm:gap-3 sm:p-4 lg:grid-cols-4">
              {SOUND_PADS.map((pad) => {
                const name = tItems(`${pad.slug}.name`);
                const note = tItems(`${pad.slug}.note`);
                const active = activeSlug === pad.slug;
                return (
                  <div
                    key={pad.slug}
                    data-active={active ? "true" : undefined}
                    className="fader-pad group/pad relative flex flex-col justify-between rounded-xl p-3 transition-[border-color,box-shadow,transform] duration-150 sm:p-3.5"
                  >
                    <button
                      type="button"
                      aria-label={t("playAria", { name })}
                      onClick={() => triggerPad(pad)}
                      className="flex w-full cursor-pointer flex-col text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
                    >
                      <div className="flex items-center justify-between gap-1.5 sm:pr-6">
                        <span className="inline-flex min-w-0 items-center gap-1.5 sm:gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "inline-grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                              active
                                ? "border-[var(--home-accent-ring)] bg-[var(--home-accent-soft)] text-[var(--home-accent)]"
                                : "border-border bg-background/70 text-muted-foreground group-hover/pad:text-foreground",
                            )}
                          >
                            <Play className="size-2.5 fill-current" />
                          </span>
                          <span className="truncate text-[13px] font-medium text-foreground sm:text-[13.5px]">
                            {name}
                          </span>
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-end justify-between gap-2">
                        <span className="line-clamp-1 text-[11px] text-muted-foreground sm:text-[11.5px]">
                          {note}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex h-3.5 shrink-0 items-end gap-[2.5px]"
                        >
                          {pad.bars.map((height, index) => (
                            <span
                              key={`${pad.slug}-${BAR_SLOTS[index]}`}
                              style={{ height: `${height}px` }}
                              className={cn(
                                "w-[2.5px] rounded-full transition-colors",
                                active
                                  ? "bg-[var(--home-accent)]"
                                  : "bg-foreground/25 group-hover/pad:bg-foreground/55",
                              )}
                            />
                          ))}
                        </span>
                      </div>
                    </button>

                    <Link
                      href={componentPath("sounds", pad.slug)}
                      prefetch={false}
                      aria-label={t("inspectAria", { name })}
                      className="absolute top-3 right-3 z-10 hidden size-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:inline-grid"
                    >
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Integrated tactile micro-interaction rail */}
            <div className="fader-well-muted mt-4 flex flex-col justify-between gap-4 rounded-2xl px-4 py-4 sm:px-5 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-foreground">{t("microRailTitle")}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t("microRailHint")}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <LikeButton
                  count={42}
                  defaultLiked
                  sound
                  onLikedChange={() => impulseMeter(0.76)}
                />
                <BookmarkButton
                  sound
                  onBookmarkedChange={() => impulseMeter(0.72)}
                />
                <CopyBadge
                  value="npx shadcn@latest add @faderui/click"
                  label={t("copyLabel")}
                  variant="outline"
                  sound
                  onClick={() => impulseMeter(0.8)}
                />
                <ShareBar
                  url="https://faderui.pages.dev"
                  title="Fader UI"
                  sound
                />
                <HoldToConfirm
                  variant="outline"
                  durationMs={600}
                  sound
                  onPointerDown={() => impulseMeter(0.56)}
                  onConfirm={() => impulseMeter(0.94)}
                >
                  {t("holdAction")}
                </HoldToConfirm>
                <ScrubNumber
                  label={t("scrubLabel")}
                  value={gainTrim}
                  min={-12}
                  max={6}
                  step={1}
                  largeStep={3}
                  unit="dB"
                  sound
                  onValueChange={(next) => {
                    setGainTrim(next);
                    impulseMeter(0.68);
                  }}
                  className="w-40 max-w-full bg-background"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Editorial 3-column spec strip (no boxes) */}
      <dl className="mt-8 grid grid-cols-1 gap-8 border-t border-border/80 pt-7 md:grid-cols-3">
        <div>
          <dt className="text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">
            {t("specs.presetsTitle", { count: SOUND_COUNT })}
          </dt>
          <dd className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
            {t("specs.presetsBody")}
          </dd>
        </div>
        <div>
          <dt className="text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">
            {t("specs.optInTitle")}
          </dt>
          <dd className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
            {t("specs.optInBody")}
          </dd>
        </div>
        <div>
          <dt className="text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">
            {t("specs.microTitle", { count: MICRO_COUNT })}
          </dt>
          <dd className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
            {t("specs.microBody")}
          </dd>
        </div>
      </dl>
    </section>
  );
}
