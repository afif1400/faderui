import * as componentItems from "@/lib/catalog/components";
import * as microItems from "@/lib/catalog/micro-interactions";
import * as soundItems from "@/lib/catalog/sounds";
import type { CatalogCategory, CatalogItemMeta } from "@/lib/catalog/types";

function collect(namespace: Record<string, unknown>, expected: CatalogCategory): CatalogItemMeta[] {
  const items: CatalogItemMeta[] = [];
  for (const value of Object.values(namespace)) {
    if (!value || typeof value !== "object" || !("entry" in value)) continue;
    const item = value as CatalogItemMeta;
    if (item.category !== expected) {
      throw new Error(`Catalog item "${item.entry.slug}" has category "${item.category}", expected "${expected}"`);
    }
    items.push(item);
  }
  return items.sort((a, b) => a.entry.slug.localeCompare(b.entry.slug));
}

export const catalogByCategory: Record<CatalogCategory, CatalogItemMeta[]> = {
  components: collect(componentItems, "components"),
  "micro-interactions": collect(microItems, "micro-interactions"),
  sounds: collect(soundItems, "sounds"),
};

export const allCatalogItems: CatalogItemMeta[] = [
  ...catalogByCategory.components,
  ...catalogByCategory["micro-interactions"],
  ...catalogByCategory.sounds,
];
