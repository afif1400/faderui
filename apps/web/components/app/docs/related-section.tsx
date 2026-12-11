"use client";

import { useInView } from "motion/react";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { DocSection } from "@/components/app/docs/doc-layout";
import { NewBadge } from "@/components/app/docs/new-badge";
import { PreviewFit } from "@/components/app/landing/preview-fit";
import { getPreview, previews } from "@/components/previews";
import { componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findComponent } from "@/lib/registry";

export type RelatedItem = {
  category: string;
  slug: string;
  name: string;
  description: string;
  badge?: "new";
  launchedAt?: string;
  /** Overrides the default component page link (for example, a variant page). */
  href?: string;
  /** The demo to show, when it is not the component's own (a variant's). */
  previewKey?: string;
};

/** The live demo for an item: its own, or its page's first example. */
function previewFor(item: RelatedItem) {
  if (item.previewKey) return previews[item.previewKey];
  const own = getPreview(item.category, item.slug);
  if (own) return own;
  const first = findComponent(item.category, item.slug)?.examples?.[0];
  return first ? previews[first.previewKey] : undefined;
}

/**
 * Pages near this one as live tiles in one frame with 1px seams. A tile
 * without a demo here shows its description.
 */
export function RelatedSection({
  related,
  heading,
  intro,
  id = "related-components",
  live = true,
}: {
  related: RelatedItem[];
  /** Replaces "Related components", as for a variant page's siblings. */
  heading?: string;
  intro?: string;
  id?: string;
  live?: boolean;
}) {
  const t = useTranslations("Docs.component");
  if (related.length === 0) return null;
  return (
    <DocSection id={id} title={heading ?? t("relatedComponents")} intro={intro}>
      <TileGrid>
        {related.map((item) => (
          <Tile key={`${item.category}/${item.slug}`} item={item} live={live} />
        ))}
      </TileGrid>
    </DocSection>
  );
}

/**
 * One frame. Each tile draws a seam inside its right and bottom edges; the
 * grid runs 1px past the frame on those sides, so the frame clips the seams
 * along its own edge, and a short last row leaves empty card, not lines.
 */
export function TileGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-border bg-card">
      <div className="-mr-px -mb-px grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">{children}</div>
    </div>
  );
}

export function Tile({ item, live = true }: { item: RelatedItem; live?: boolean }) {
  const t = useTranslations("Landing.card");
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "200px 0px" });
  const [hover, setHover] = useState(false);
  const Preview = live ? previewFor(item) : undefined;

  return (
    <article
      ref={ref}
      className="group/tile relative flex h-[200px] min-w-0 flex-col overflow-hidden bg-card shadow-[inset_-1px_-1px_0_var(--border)] transition-colors duration-200 hover:bg-surface-2/50 sm:h-[220px]"
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      {Preview ? (
        inView ? (
          <PreviewFit hover={hover} maxScale={1} stageWidth={400} className="m-0 rounded-none bg-transparent p-3">
            <Preview />
          </PreviewFit>
        ) : (
          <div aria-hidden="true" className="min-h-0 flex-1" />
        )
      ) : (
        <p className="line-clamp-4 flex-1 px-3.5 pt-3.5 text-sm text-muted-foreground">
          {item.description}
        </p>
      )}
      <div className="flex min-w-0 items-center justify-between gap-2 px-3.5 pt-2 pb-3 text-[13px]">
        <span className="truncate font-semibold text-foreground">{item.name}</span>
        {item.badge === "new" ? <NewBadge launchedAt={item.launchedAt} /> : null}
      </div>
      <Link
        href={item.href ?? componentPath(item.category, item.slug)}
        prefetch={false}
        aria-label={t("view", { name: item.name })}
        className="absolute inset-0 z-20 outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
      />
    </article>
  );
}
