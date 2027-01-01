import * as componentPreviews from "@/components/previews/components";
import type { LazyComponent, PreviewRegistration } from "@/components/previews/lazy";
import * as microPreviews from "@/components/previews/micro-interactions";
import * as soundPreviews from "@/components/previews/sounds";

function collect(namespace: Record<string, unknown>): [string, LazyComponent][] {
  const entries: [string, LazyComponent][] = [];
  for (const value of Object.values(namespace)) {
    if (!value || typeof value !== "object" || !("key" in value) || !("Component" in value)) continue;
    const item = value as PreviewRegistration;
    entries.push([item.key, item.Component]);
  }
  return entries.sort((a, b) => a[0].localeCompare(b[0]));
}

export const previews: Record<string, LazyComponent> = Object.fromEntries([
  ...collect(componentPreviews),
  ...collect(microPreviews),
  ...collect(soundPreviews),
]);

export function getPreview(category: string, slug: string) {
  return previews[`${category}/${slug}`];
}
