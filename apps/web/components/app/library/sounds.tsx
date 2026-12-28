"use client";

import { Play } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { CopyInstall } from "@/components/app/library/copy-install";
import { GroupTitle } from "@/components/app/library/gallery";
import { componentPath } from "@/lib/component-paths";
import { groupItems, groupsOf } from "@/lib/library-groups";
import { Link } from "@/lib/navigation";
import type { ComponentEntry } from "@/lib/registry";
import type { Sound } from "@/lib/sound";
import { SOUND_WAVES } from "@/lib/sound-waves";
import * as sounds from "@/lib/sounds";
import { cn } from "@/lib/utils";

const GROUPS = groupsOf("sounds");

/** `soft-tap` is `softTap` in code. */
const camel = (slug: string) => slug.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
const soundOf = (slug: string) => (sounds as unknown as Record<string, Sound | undefined>)[`${camel(slug)}Sound`];
const waveOf = (slug: string) => SOUND_WAVES[slug] ?? { ms: 0, shape: [] };

/** Plays a sound by its slug. A press is a clear wish to hear it, so it turns the site's sound on if it was off. */
function usePlay() {
  const { enabled, setEnabled } = useSiteSound();
  const waiting = useRef<string | null>(null);
  useEffect(() => {
    const slug = waiting.current;
    if (!enabled || !slug) return;
    waiting.current = null;
    // The provider above turns the sound on in its own effect, which runs after this one.
    queueMicrotask(() => soundOf(slug)?.play());
  }, [enabled]);
  return (slug: string) => {
    if (enabled) return void soundOf(slug)?.play();
    waiting.current = slug;
    setEnabled(true);
  };
}

/** A sound's shape as thin bars around a middle line. */
function Bars({ shape, count, className }: { shape: number[]; count: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-full items-center justify-center gap-[2px]", className)}>
      {Array.from({ length: count }, (_, index) => {
        const from = Math.floor((index / count) * shape.length);
        const to = Math.max(from + 1, Math.floor(((index + 1) / count) * shape.length));
        const height = Math.max(3, ...shape.slice(from, to));
        // biome-ignore lint/suspicious/noArrayIndexKey: the bars never change their order.
        return <span key={index} style={{ height: `${height}%` }} className="w-[2px] shrink-0 rounded-full bg-current" />;
      })}
    </span>
  );
}

const ALL = GROUPS.flatMap(groupItems);
const TOTAL_MS = ALL.reduce((sum, item) => sum + waveOf(item.slug).ms, 0);

export const SOUND_COUNT = ALL.length;
/** All of them, one after the other, to a tenth of a second. */
export const SOUND_SECONDS = Math.round(TOTAL_MS / 100) / 10;

/** Every sound in one row, each key as wide as the sound is long. Press one, or drag across them. */
export function SoundStrip() {
  const t = useTranslations("Library.sounds");
  const play = usePlay();
  const strip = useRef<HTMLDivElement>(null);
  const played = useRef(-1);
  const down = useRef(false);
  const [at, setAt] = useState(() => ALL.findIndex((item) => item.slug === "success-chime"));
  const now = ALL[at] as ComponentEntry;

  const playAt = (index: number) => {
    if (index === played.current) return;
    played.current = index;
    setAt(index);
    play((ALL[index] as ComponentEntry).slug);
  };
  const under = (event: PointerEvent) => {
    const key = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-key]");
    return key && strip.current?.contains(key) ? Number(key.dataset.key) : -1;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (at + step + ALL.length) % ALL.length;
    playAt(next);
    strip.current?.querySelector<HTMLElement>(`[data-key="${next}"]`)?.focus();
  };

  return (
    <div>
      <div
        ref={strip}
        role="toolbar"
        aria-label={t("strip", { count: ALL.length })}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          down.current = true;
          played.current = -1;
          const index = under(event);
          if (index >= 0) playAt(index);
        }}
        onPointerMove={(event) => {
          const index = under(event);
          if (index < 0) return;
          if (down.current) playAt(index);
          else setAt(index);
        }}
        onPointerUp={() => {
          down.current = false;
        }}
        onPointerLeave={() => {
          down.current = false;
        }}
        className="flex cursor-pointer touch-pan-y select-none max-md:flex-wrap max-md:gap-y-3"
      >
        {ALL.map((item, index) => {
          const { ms, shape } = waveOf(item.slug);
          return (
            <button
              key={item.slug}
              type="button"
              data-key={index}
              tabIndex={index === at ? 0 : -1}
              aria-label={t("play", { name: item.name })}
              // The pointer plays on the way down. This is Enter and Space.
              onClick={(event) => {
                if (event.detail) return;
                played.current = -1;
                playAt(index);
              }}
              // Room for a finger, and more for a longer sound.
              style={{ flex: `${550 / ALL.length + (450 * ms) / TOTAL_MS} 1 0` }}
              className={cn(
                "h-24 min-w-0 overflow-hidden rounded-md transition-colors duration-150 focus-visible:-outline-offset-2 max-md:min-w-10 md:h-40",
                index === at ? "text-foreground" : "text-border-strong",
              )}
            >
              <Bars shape={shape} count={Math.round(6 + (ms / TOTAL_MS) * 150)} className="pointer-events-none" />
            </button>
          );
        })}
      </div>
      <p className="mt-6 flex items-center justify-between gap-4 font-mono text-sm text-muted-foreground md:text-base">
        <Link href={componentPath("sounds", now.slug)} prefetch={false} className="rounded-sm text-foreground">
          {camel(now.slug)}
        </Link>
        <span className="tabular-nums">{t("length", { ms: waveOf(now.slug).ms })}</span>
      </p>
    </div>
  );
}

function SoundCell({ item, play }: { item: ComponentEntry; play: (slug: string) => void }) {
  const t = useTranslations("Library.sounds");
  const { ms, shape } = waveOf(item.slug);
  return (
    <li className="group/cell relative h-47 border-r border-b border-border transition-colors duration-200 hover:bg-card has-[button:active]:bg-surface-2">
      <button
        type="button"
        onClick={() => play(item.slug)}
        aria-label={t("play", { name: item.name })}
        className="absolute inset-0 cursor-pointer text-muted-foreground/70 transition-colors duration-150 focus-visible:-outline-offset-2 group-hover/cell:text-foreground active:text-foreground"
      >
        {/* On phones every third bar is left out, so the longest sound still fits its cell. */}
        <Bars
          shape={shape}
          count={Math.round(8 + Math.sqrt(ms) * 2.6)}
          className="px-5 py-13 max-md:[&>:nth-child(3n)]:hidden"
        />
        <span className="absolute bottom-3.5 left-4 flex items-center gap-2 text-[13px] text-ink-3 tabular-nums transition-colors group-hover/cell:text-foreground md:left-5">
          <Play aria-hidden="true" className="size-3 fill-current" />
          {t("length", { ms })}
        </span>
      </button>
      <div className="pointer-events-none relative flex items-center justify-between px-4 pt-3.5 md:px-5">
        <Link
          href={componentPath("sounds", item.slug)}
          prefetch={false}
          className="pointer-events-auto rounded-sm font-mono text-[13px] tracking-[-0.01em] text-ink-3 transition-colors group-hover/cell:text-foreground hover:underline hover:underline-offset-4"
        >
          {camel(item.slug)}
        </Link>
        <CopyInstall slug={item.slug} name={item.name} className="pointer-events-auto -mr-2 text-ink-3" />
      </div>
    </li>
  );
}

/** The sounds page: each one drawn as it is, all the same size, and a press anywhere on it plays it. */
export function SoundSheet() {
  const play = usePlay();
  return GROUPS.map((group) => (
    <section
      key={group.id}
      id={group.id}
      aria-labelledby={`${group.id}-title`}
      className="scroll-mt-16 pt-14 first:pt-10 lg:scroll-mt-8"
    >
      <GroupTitle group={group} />
      <div className="overflow-clip border-y border-border">
        <ul className="-mr-px -mb-px grid grid-cols-2 xl:grid-cols-4">
          {groupItems(group).map((item) => (
            <SoundCell key={item.slug} item={item} play={play} />
          ))}
        </ul>
      </div>
    </section>
  ));
}
