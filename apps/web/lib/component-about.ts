import { allCatalogItems } from "@/lib/catalog";
import type { ComponentAbout, ComponentFaq } from "@/lib/catalog/types";

export type { ComponentAbout, ComponentFaq };

/**
 * Long-form notes for a component page, assembled from per-item catalog
 * metadata under `lib/catalog/<category>/<slug>.ts`.
 */
export const componentAbout: Record<string, ComponentAbout> = Object.fromEntries(
  allCatalogItems.map((item) => [item.entry.slug, item.about]),
);
