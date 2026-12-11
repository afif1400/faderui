import { type Metadata, pageMetadata } from "@/lib/head";
import { ogImagePath } from "@/lib/og-paths";
import { guidePages } from "@/lib/seo-pages/guides";
import type { SeoPage, SeoPageKind } from "@/lib/seo-pages/types";

export function seoPagePath(kind: SeoPageKind, slug: string) {
  return `/${kind}/${slug}`;
}

export function seoPages(_kind: SeoPageKind): SeoPage[] {
  return guidePages;
}

export function findSeoPage(kind: SeoPageKind, slug: string) {
  return seoPages(kind).find((page) => page.slug === slug);
}

export function seoPageMetadata(kind: SeoPageKind, page: SeoPage): Metadata {
  const path = seoPagePath(kind, page.slug);
  return pageMetadata({
    path,
    title: page.title,
    description: page.description,
    type: "article",
    image: ogImagePath("guide", page.slug),
    imageAlt: page.heading,
    types: { "text/markdown": `${path}.md` },
  });
}
