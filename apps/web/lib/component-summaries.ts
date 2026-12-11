import { allCatalogItems } from "@/lib/catalog";

/**
 * One-line summaries shown under each component page title, assembled from
 * per-item catalog metadata. One sentence, 80 characters or fewer, no em dashes.
 */
export const SUMMARY_MAX = 80;

export const componentSummaries: Record<string, string> = Object.fromEntries(
  allCatalogItems.map((item) => [item.entry.slug, item.summary]),
);
