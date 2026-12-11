"use client";

import { ArrowUpRight, Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "use-intl";
import { useSiteSound } from "@/components/app/chrome/site-sound";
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

/**
 * Interactive sound gallery. Each card lets visitors audition the Web Audio preset
 * right on `/sounds` and open its page for usage code and install command.
 */
export function SoundGallery({ components }: { components: ComponentEntry[] }) {
  const t = useTranslations("Docs.category.sounds");
  const { enabled, setEnabled } = useSiteSound();

  if (components.length === 0) return null;

  return (
    <section className="mt-8 flex flex-col gap-6">
      <div className="flex h-8 items-center">
        {enabled ? (
          <p className="text-sm text-muted-foreground">{t("keysHint")}</p>
        ) : (
          <button
            type="button"
            onClick={() => setEnabled(true)}
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <VolumeX aria-hidden="true" className="size-4" />
            {t("muted")}
          </button>
        )}
      </div>
      <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {components.map((item) => {
          const sound = SOUND_BY_SLUG[item.slug];
          return (
            <li
              key={item.slug}
              className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-border-strong"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!enabled) setEnabled(true);
                      sound?.play();
                    }}
                    aria-label={t("play", { name: item.name })}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md text-left font-medium text-foreground outline-none transition-colors hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-border bg-surface-2 text-muted-foreground transition-colors group-hover:border-border-strong group-hover:text-foreground">
                      <Volume2 aria-hidden="true" className="size-3.5" />
                    </span>
                    <span>{item.name}</span>
                  </button>
                  <Link
                    href={componentPath("sounds", item.slug)}
                    aria-label={t("open", { name: item.name })}
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                <code className="truncate font-mono text-[11px] text-ink-3">
                  @faderui/{item.slug}
                </code>
                <Link
                  href={componentPath("sounds", item.slug)}
                  className="shrink-0 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("code")}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
