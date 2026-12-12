"use client";

import { ArrowUpRight } from "lucide-react";
import { useInView } from "motion/react";
import { useRef } from "react";
import { useTranslations } from "use-intl";
import { PreviewFit } from "@/components/app/landing/preview-fit";
import { previews } from "@/components/previews";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { WallTile } from "./wall-picks";

/** Asymmetric 12-column exhibition spans for the 6-cell home wall (7/5, 5/7, 7/5). */
const WALL_SPANS = [
  "lg:col-span-7",
  "lg:col-span-5",
  "lg:col-span-5",
  "lg:col-span-7",
  "lg:col-span-7",
  "lg:col-span-5",
] as const;

/**
 * Quiet gallery cell: pure background stage rendering the real component at 1:1
 * scale with minimal chrome — component name, whisper interaction hint, and link.
 */
export function LiveTile({
  tile,
  variant = "card",
  showSummary = false,
  className,
}: {
  tile: WallTile;
  variant?: "flush" | "card";
  showSummary?: boolean;
  className?: string;
}) {
  const t = useTranslations("Landing.wall");
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "300px 0px" });
  const Preview = previews[tile.previewKey];
  const isFlush = variant === "flush";

  return (
    <article
      ref={ref}
      className={cn(
        "group/tile relative flex min-w-0 flex-col overflow-hidden transition-colors duration-200",
        isFlush
          ? "min-h-[19.5rem] bg-background hover:bg-card/65 sm:min-h-[21.5rem]"
          : "min-h-[19rem] rounded-2xl border border-border bg-card hover:border-border-strong sm:min-h-[20.5rem]",
        className,
      )}
    >
      <div
        className={cn(
          "relative z-[1] flex min-h-0 flex-1 items-center justify-center px-6 pt-8 pb-4 sm:px-8",
          tile.category === "sounds" && "sound-rings",
          !isFlush && "bg-background/60",
        )}
      >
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

      <div
        className={cn(
          "flex min-w-0 items-center justify-between gap-3 border-t border-border/70 px-5 py-3.5 sm:px-6",
          !isFlush && "bg-card",
        )}
      >
        <div className="min-w-0">
          <Link
            href={tile.href}
            prefetch={false}
            className="block truncate text-[13.5px] font-medium text-foreground outline-none after:absolute after:inset-0 after:z-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            {tile.name}
          </Link>
          {showSummary && tile.summary ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{tile.summary}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 text-ink-3 transition-colors group-hover/tile:text-foreground">
          {tile.hint ? (
            <span className="font-mono text-[11px]">{t(`hints.${tile.hint}`)}</span>
          ) : null}
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 transition-transform duration-150 group-hover/tile:translate-x-0.5 group-hover/tile:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/tile:translate-none"
          />
        </div>
      </div>
    </article>
  );
}

/**
 * Flush architectural hairline exhibition grid used on both the home showcase
 * (`layout="wall"`) and category index pages (`layout="even"`).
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
  const isWall = layout === "wall";
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-px bg-border",
        isWall
          ? "md:grid-cols-2 lg:grid-cols-12"
          : "overflow-hidden rounded-2xl border border-border md:grid-cols-2 xl:grid-cols-3",
        className,
      )}
    >
      {tiles.map((tile, index) => (
        <LiveTile
          key={tile.key}
          tile={tile}
          variant="flush"
          showSummary={false}
          className={cn(
            isWall && WALL_SPANS[index % WALL_SPANS.length],
            roomy && "min-h-[19.5rem] sm:min-h-[21rem]",
          )}
        />
      ))}
    </div>
  );
}
