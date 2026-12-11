import { allCatalogItems } from "@/lib/catalog";
import type { ComponentDates } from "@/lib/catalog/types";

export type { ComponentDates };

/**
 * Component publication and modification dates assembled from per-item catalog
 * metadata under `lib/catalog/<category>/<slug>.ts`.
 */
const COMPONENT_DATES: Record<string, ComponentDates> = Object.fromEntries(
  allCatalogItems.map((item) => [`${item.category}/${item.entry.slug}`, item.dates]),
);

export function componentDates(category: string, slug: string): ComponentDates {
  const dates = COMPONENT_DATES[`${category}/${slug}`];
  if (!dates) {
    throw new Error(`Missing component dates for ${category}/${slug}`);
  }
  return dates;
}
