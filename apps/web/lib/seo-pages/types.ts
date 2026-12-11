import type { ComponentFaq } from "@/lib/component-about";

/**
 * Search landing pages: tutorials at /guides/<slug>, listed at /guides (linked
 * from the footer), in the sitemap and in llms.txt. They link out to component pages
 * through `components`.
 */
export type SeoPageSection = {
  heading: string;
  paragraphs: string[];
  list?: string[];
  code?: { code: string; lang: string; filename?: string };
  /** A comparison table; the first cell of each row is its header. */
  table?: { columns: string[]; rows: string[][] };
};

export type SeoPage = {
  slug: string;
  /** <title> before the " · Fader UI" suffix. */
  title: string;
  description: string;
  heading: string;
  intro: string;
  sections: SeoPageSection[];
  faq: ComponentFaq[];
  /** Registry slugs rendered as component cards. */
  components: string[];
  publishedAt: string;
  updatedAt: string;
};

export type SeoPageKind = "guides";
