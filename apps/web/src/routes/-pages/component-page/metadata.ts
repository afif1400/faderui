import { componentPath } from "@/lib/component-paths";
import { type Metadata, pageMetadata } from "@/lib/head";
import { ogImagePath } from "@/lib/og-paths";
import type { ComponentEntry } from "@/lib/registry";

export function componentMetadata({
  catSlug,
  comp,
  keywords,
  title,
  description,
  imageAlt,
}: {
  catSlug: string;
  comp: ComponentEntry;
  keywords: string[];
  title: string;
  description: string;
  imageAlt: string;
}): Metadata {
  const installSlugs =
    comp.examples?.flatMap((example) => (example.installSlug ? [example.installSlug] : [])) ?? [];
  const registryItem = installSlugs[0] ? `/r/${installSlugs[0]}.json` : `/r/${comp.slug}.json`;
  const directoryItem = installSlugs[0] ? `/${installSlugs[0]}.json` : `/${comp.slug}.json`;
  const path = componentPath(catSlug, comp.slug);

  return pageMetadata({
    path,
    title,
    description,
    keywords,
    type: "article",
    image: ogImagePath("component", comp.slug),
    imageAlt,
    types: {
      "application/json": installSlugs.length > 0 ? `/r/${comp.slug}` : `/r/${comp.slug}.json`,
      "text/plain": `/r/${comp.slug}/raw`,
      // The same docs as Markdown, for an agent that fetched the HTML.
      "text/markdown": `${path}.md`,
    },
    other: {
      "faderui:category": catSlug,
      "faderui:component": comp.slug,
      "faderui:registry-item": registryItem,
      "faderui:directory-item": directoryItem,
      ...(installSlugs.length > 0
        ? { "faderui:variant-registry-items": installSlugs.map((slug) => `/r/${slug}.json`) }
        : {}),
    },
  });
}
