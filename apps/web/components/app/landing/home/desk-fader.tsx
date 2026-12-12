"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";
import {
  SpeedPresets,
  SpeedSlider,
  SpeedValue,
  useReducedMotionQuery,
} from "@/components/app/chrome/speed-control";

const DESK_PRESETS = [0.2, 0.5, 1] as const;

/**
 * The fader on the wall's desk: large mixer fader + 1-click slow-mo presets
 * right where the demos live. While it is on screen the top bar's chip stays
 * tucked away (`data-desk-fader` on the root element).
 */
export function DeskFader() {
  const t = useTranslations("Landing.wall");
  const chrome = useTranslations("Chrome.speed");
  const reduced = useReducedMotionQuery();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => {
        root.dataset.deskFader = entry.isIntersecting ? "in" : "out";
      },
      // The top bar covers the first 64px.
      { rootMargin: "-64px 0px 0px 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      delete root.dataset.deskFader;
    };
  }, []);

  if (reduced) {
    return <p className="min-w-0 grow basis-full text-sm text-ink-3 lg:basis-0">{t("reducedNote")}</p>;
  }
  return (
    <div
      ref={ref}
      className="flex min-w-0 grow basis-full flex-wrap items-center gap-x-4 gap-y-2.5 motion-reduce:hidden lg:basis-0 lg:flex-nowrap"
    >
      <div className="flex shrink-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="font-mono text-[11px] tracking-[0.08em] text-ink-3 uppercase"
        >
          {chrome("title")}
        </span>
        <SpeedValue className="h-7 min-w-11 rounded-md bg-transparent px-1 font-mono text-xs font-medium text-foreground hover:bg-surface-2" />
      </div>
      <SpeedSlider large className="min-w-[9rem] flex-1" />
      <SpeedPresets
        presets={DESK_PRESETS}
        className="shrink-0 border-transparent bg-transparent p-0"
      />
    </div>
  );
}
