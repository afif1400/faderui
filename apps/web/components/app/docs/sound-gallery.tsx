"use client";

import { ArrowUpRight, Play, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { CopyButton } from "@/components/app/docs/copy-button";
import { installCommandText } from "@/components/app/docs/install-command";
import { Button } from "@/components/ui/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import type { ComponentEntry } from "@/lib/registry";
import {
  clickSound,
  confirmSound,
  detentSound,
  dismissSound,
  dropSound,
  errorSound,
  keyPressSound,
  keyReleaseSound,
  latchSound,
  notchSound,
  notifySound,
  pickUpSound,
  popInSound,
  popOutSound,
  rimTapSound,
  type Sound,
  sharpClickSound,
  slideInSound,
  snapSound,
  softTapSound,
  stepDownSound,
  stepUpSound,
  successChimeSound,
  tickSound,
  toggleOffSound,
  toggleOnSound,
  unlockSound,
  warningSound,
  whooshSound,
} from "@/lib/sounds";
import { cn } from "@/lib/utils";

const SOUND_BY_SLUG: Record<string, Sound> = {
  click: clickSound,
  confirm: confirmSound,
  detent: detentSound,
  dismiss: dismissSound,
  drop: dropSound,
  error: errorSound,
  "key-press": keyPressSound,
  "key-release": keyReleaseSound,
  latch: latchSound,
  notch: notchSound,
  notify: notifySound,
  "pick-up": pickUpSound,
  "pop-in": popInSound,
  "pop-out": popOutSound,
  "rim-tap": rimTapSound,
  "sharp-click": sharpClickSound,
  "slide-in": slideInSound,
  snap: snapSound,
  "soft-tap": softTapSound,
  "step-down": stepDownSound,
  "step-up": stepUpSound,
  "success-chime": successChimeSound,
  tick: tickSound,
  "toggle-off": toggleOffSound,
  "toggle-on": toggleOnSound,
  unlock: unlockSound,
  warning: warningSound,
  whoosh: whooshSound,
};

type SoundGroup = "all" | "clicks" | "toggles" | "feedback" | "motion";

const SOUND_GROUP_BY_SLUG: Record<string, Exclude<SoundGroup, "all">> = {
  click: "clicks",
  "sharp-click": "clicks",
  "soft-tap": "clicks",
  "rim-tap": "clicks",
  "key-press": "clicks",
  "key-release": "clicks",
  tick: "clicks",
  detent: "toggles",
  notch: "toggles",
  latch: "toggles",
  snap: "toggles",
  "toggle-on": "toggles",
  "toggle-off": "toggles",
  "step-up": "toggles",
  "step-down": "toggles",
  confirm: "feedback",
  "success-chime": "feedback",
  notify: "feedback",
  error: "feedback",
  warning: "feedback",
  dismiss: "feedback",
  unlock: "feedback",
  "pick-up": "motion",
  drop: "motion",
  "pop-in": "motion",
  "pop-out": "motion",
  "slide-in": "motion",
  whoosh: "motion",
};

const SOUND_GROUPS: readonly SoundGroup[] = ["all", "clicks", "toggles", "feedback", "motion"];

/**
 * Interactive Web Audio soundboard for `/sounds`. Explains how zero-asset
 * synthesized sounds work, groups all 28 presets by UI role, lets visitors
 * audition any pad with a click, and provides one-click CLI copy + source links.
 */
export function SoundGallery({ components }: { components: ComponentEntry[] }) {
  const t = useTranslations("Docs.category.sounds");
  const { enabled, setEnabled } = useSiteSound();
  const [group, setGroup] = useState<SoundGroup>("all");
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);
  const pendingSlugRef = useRef<string | null>(null);

  // When a user clicks a pad while site sound is muted, play once SoundProvider commits enabled=true.
  useEffect(() => {
    if (!enabled || !pendingSlugRef.current) return;
    const slug = pendingSlugRef.current;
    pendingSlugRef.current = null;
    SOUND_BY_SLUG[slug]?.play();
  }, [enabled]);

  const counts = useMemo(() => {
    const out: Record<SoundGroup, number> = {
      all: components.length,
      clicks: 0,
      toggles: 0,
      feedback: 0,
      motion: 0,
    };
    for (const item of components) {
      const role = SOUND_GROUP_BY_SLUG[item.slug] ?? "clicks";
      out[role] += 1;
    }
    return out;
  }, [components]);

  const filtered = useMemo(() => {
    if (group === "all") return components;
    return components.filter((item) => (SOUND_GROUP_BY_SLUG[item.slug] ?? "clicks") === group);
  }, [components, group]);

  if (components.length === 0) return null;

  return (
    <section className="mt-8 flex flex-col gap-6">
      {/* 3-cell explainer strip: makes what /sounds does immediately obvious */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
        <div className="bg-card p-4 sm:p-5">
          <p className="text-[13.5px] font-semibold text-foreground">{t("how.zeroTitle")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            {t("how.zeroBody")}
          </p>
        </div>
        <div className="bg-card p-4 sm:p-5">
          <p className="text-[13.5px] font-semibold text-foreground">{t("how.auditionTitle")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            {t("how.auditionBody")}
          </p>
        </div>
        <div className="bg-card p-4 sm:p-5">
          <p className="text-[13.5px] font-semibold text-foreground">{t("how.useTitle")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            {t("how.useBody")}
          </p>
        </div>
      </div>

      {/* Role filter + mute status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto scrollbar-hide [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:[mask-image:none]">
          <SegmentedControl
            aria-label={t("filterLabel")}
            value={group}
            onValueChange={(next) => {
              if (next) setGroup(next as SoundGroup);
            }}
          >
            {SOUND_GROUPS.map((item) => (
              <SegmentedControlItem key={item} value={item}>
                <span>{t(`filters.${item}`)}</span>
                <span className="ml-1.5 hidden font-mono text-[11px] text-ink-3 tabular-nums sm:inline">
                  {counts[item]}
                </span>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <div className="flex items-center">
          {enabled ? (
            <p className="text-xs text-ink-3">{t("keysHint")}</p>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setEnabled(true)}>
              <VolumeX aria-hidden="true" className="size-3.5" />
              <span>{t("muted")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Flush hairline soundboard grid */}
      <ul className="grid w-full grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((item) => {
          const sound = SOUND_BY_SLUG[item.slug];
          const isActive = lastPlayed === item.slug;
          const cli = installCommandText(item.slug);
          return (
            <li
              key={item.slug}
              className={cn(
                "flex flex-col justify-between bg-background transition-colors",
                isActive ? "bg-card/80" : "hover:bg-card/50",
              )}
            >
              <div className="flex flex-1 flex-col justify-between p-4.5 sm:p-5">
                <div>
                  <span className="text-[14.5px] font-medium text-foreground">{item.name}</span>
                  <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Button
                    variant={isActive ? "primary" : "outline"}
                    size="sm"
                    aria-label={t("play", { name: item.name })}
                    onClick={() => {
                      setLastPlayed(item.slug);
                      if (!enabled) {
                        pendingSlugRef.current = item.slug;
                        setEnabled(true);
                      } else {
                        sound?.play();
                      }
                    }}
                  >
                    <Play aria-hidden="true" className="size-3 fill-current" />
                    <span>{t("playLabel")}</span>
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/70 px-4.5 py-2.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <CopyButton
                    text={cli}
                    label={t("copyCli")}
                    ariaLabel={t("copyCliFor", { name: item.name })}
                    className="h-7 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-muted-foreground shadow-none hover:border-border-strong hover:text-foreground"
                  />
                </div>
                <Link
                  href={componentPath("sounds", item.slug)}
                  aria-label={t("open", { name: item.name })}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>{t("code")}</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
