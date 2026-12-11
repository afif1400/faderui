"use client";

import {
  ArrowUpDown,
  ArrowUpRight,
  Hand,
  Keyboard,
  type LucideIcon,
  MousePointer2,
  MoveHorizontal,
  PlayCircle,
  Pointer,
  TextCursorInput,
} from "lucide-react";
import { useInView } from "motion/react";
import { type CSSProperties, useRef } from "react";
import { useTranslations } from "use-intl";
import { PreviewFit } from "@/components/app/landing/preview-fit";
import { previews } from "@/components/previews";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { WallHint, WallTile } from "./wall-picks";

const HINT_ICONS: Record<WallHint, LucideIcon> = {
  hover: MousePointer2,
  press: Pointer,
  pressHold: Hand,
  drag: MoveHorizontal,
  type: TextCursorInput,
  scroll: ArrowUpDown,
  plays: PlayCircle,
  keys: Keyboard,
};

const STAGE_DOTS: CSSProperties = {
  backgroundImage:
    "radial-gradient(color-mix(in oklab, var(--foreground) 9%, transparent) 1px, transparent 1.2px)",
  backgroundSize: "20px 20px",
  backgroundPosition: "10px 10px",
};

/**
 * One spacious interactive showcase card: a clean dotted stage rendering the
 * live component at natural 1:1 scale, paired with a breathing footer linking
 * directly to its docs page.
 */
export function LiveTile({
  tile,
  showSummary = false,
  className,
}: {
  tile: WallTile;
  showSummary?: boolean;
  className?: string;
}) {
  const t = useTranslations("Landing.wall");
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "300px 0px" });
  const Preview = previews[tile.previewKey];
  const hint = tile.hint;
  const Icon = hint ? HINT_ICONS[hint] : null;

  return (
    <article
      ref={ref}
      className={cn(
        "group/tile relative flex min-h-[20rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-sm sm:min-h-[21.5rem]",
        className,
      )}
    >
      <div
        style={STAGE_DOTS}
        className="relative z-[1] flex min-h-0 flex-1 items-center justify-center bg-background/60 px-5 pt-10 pb-6 sm:px-7"
      >
        {hint && Icon ? (
          <span className="pointer-events-none absolute top-3 left-3.5 z-[2] inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-xs">
            <Icon aria-hidden="true" className="size-3" />
            {t(`hints.${hint}`)}
          </span>
        ) : null}
        {inView && Preview ? (
          <PreviewFit
            hover={false}
            interactive
            stageWidth={tile.stage ?? 380}
            maxScale={tile.zoom}
            boxOnly={tile.fitBox}
            className="m-0 rounded-none bg-transparent p-0"
          >
            <Preview />
          </PreviewFit>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center justify-between gap-3 border-t border-border bg-card px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <Link
            href={tile.href}
            prefetch={false}
            className="block truncate text-sm font-semibold text-foreground outline-none after:absolute after:inset-0 after:z-0 group-hover/tile:underline group-hover/tile:underline-offset-[3px] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
          >
            {tile.name}
          </Link>
          {showSummary && tile.summary ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{tile.summary}</p>
          ) : null}
        </div>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/tile:translate-x-0.5 group-hover/tile:-translate-y-0.5 group-hover/tile:text-foreground"
        />
      </div>
    </article>
  );
}

/**
 * Spacious card grid for the home showcase (`layout="wall"`, 2 generous columns)
 * and category index pages (`layout="even"`, 2 columns on laptops and 3 on wide displays).
 */
export function TileFrame({
  tiles,
  layout = "even",
  roomy = false,
  className,
}: {
  tiles: WallTile[];
  layout?: "wall" | "even";
  roomy?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:gap-5",
        layout === "wall" ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3",
        className,
      )}
    >
      {tiles.map((tile) => (
        <LiveTile
          key={tile.key}
          tile={tile}
          showSummary={layout === "even"}
          className={roomy ? "min-h-[20.5rem] sm:min-h-[21.5rem]" : undefined}
        />
      ))}
    </div>
  );
}
