import { allCatalogItems } from "@/lib/catalog";
import type { ComponentSeo } from "@/lib/catalog/types";

export type { ComponentSeo };

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 165;

/**
 * Search titles and meta descriptions for every component page, assembled from
 * per-item catalog metadata under `lib/catalog/<category>/<slug>.ts`.
 */
export const componentSeo: Record<string, ComponentSeo> = Object.fromEntries(
  allCatalogItems.map((item) => [item.entry.slug, item.seo]),
);
