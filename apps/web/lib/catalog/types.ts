import type { AgentGuide } from "@/lib/agent-guides";

export type CatalogCategory = "components" | "micro-interactions" | "sounds";

/** Contributor credit shown on the website only. */
export type ComponentCredit = {
  name: string;
  url: string;
  avatar?: string;
};

export type ComponentExample = {
  slug: string;
  name: string;
  description?: string;
  /** Contributor credit for this example, shown on the website only. */
  credit?: ComponentCredit;
  badge?: "new";
  /** ISO date this example shipped. */
  launchedAt?: string;
  /** Optional install slug for examples that have their own registry command. */
  installSlug?: string;
  /** Source file shown under Source tab. */
  file: string;
  /** Key into the previews registry (e.g. "components/button"). */
  previewKey: string;
  /** Path to the preview file used for the Usage tab. */
  previewFile: string;
  /** Optional composition file shown instead of the live preview source. */
  usageFile?: string;
};

export type ComponentEntry = {
  slug: string;
  name: string;
  description: string;
  file: string;
  /**
   * Contributor credit for a page without `examples`, shown on the website
   * only. Pages with examples credit each example instead; when every example
   * shares one contributor, the page shows that credit under the title once.
   */
  credit?: ComponentCredit;
  badge?: "new";
  /** ISO date the component shipped. Drives newest-first order in the landing
   * wall. Set it when adding a "new" component. */
  launchedAt?: string;
  /** Optional hand-tuned SEO keywords, merged on top of generated ones. */
  keywords?: string[];
  /** Extra source files bundled under this slug (e.g. multi-file components). */
  extraFiles?: string[];
  /** Optional composition file shown instead of the live preview source. */
  usageFile?: string;
  /** Per-example breakdown rendered as separate Preview / Usage / Source on the page. */
  examples?: ComponentExample[];
  /** Optional behavior guide rendered on the component documentation page. */
  guide?: AgentGuide;
};

export type ComponentFaq = {
  question: string;
  answer: string;
};

export type ComponentAbout = {
  /** What the component is and what it takes care of. */
  overview: string;
  /** Concrete places it fits. */
  useWhen: string[];
  /** Keyboard, screen reader and reduced-motion behavior. */
  accessibility: string;
  faq: ComponentFaq[];
};

export type ComponentSeo = {
  title: string;
  description: string;
};

export type ComponentDates = {
  publishedAt: string;
  updatedAt: string;
};

export type PickerRow = {
  ask: string;
  install: string[];
  avoid: string;
};

/**
 * Single per-item metadata record for a v1 component, micro-interaction, or sound.
 * Each item lives in its own file under `lib/catalog/<category>/<slug>.ts` and is
 * re-exported by one line in that folder's `index.ts` barrel.
 */
export type CatalogItemMeta = {
  category: CatalogCategory;
  entry: ComponentEntry;
  summary: string;
  seo: ComponentSeo;
  about: ComponentAbout;
  dates: ComponentDates;
  picker?: PickerRow[];
};

export function defineCatalogItem<T extends CatalogItemMeta>(meta: T): T {
  return meta;
}
