import { categoryPath, componentPath } from "@/lib/component-paths";
import type { JsonLdSchema } from "@/components/app/analytics/json-ld";
import { componentDates } from "@/lib/component-dates";
import type { ComponentFaq } from "@/lib/component-about";
import { ogImagePath } from "@/lib/og-paths";
import {
  type CategoryEntry,
  type ComponentEntry,
  allComponents,
  registry,
} from "@/lib/registry";
import { SITE_URL } from "@/lib/site";

export const SITE = SITE_URL;
export const SITE_NAME = "Fader UI";
export const SITE_TAGLINE = "React components AI can use. Changes you can undo";
export const SITE_DESCRIPTION =
  "Open-source animated React components, micro-interactions, and Web Audio sounds built on UI SDK and Tailwind CSS. Copy the source with one command.";
/** The project is the author; no person is named. */
export const AUTHOR = SITE_NAME;

const abs = (path: string) => (path.startsWith("http") ? path : `${SITE}${path}`);

const KEYWORD_SUFFIXES = [
  "component",
  "React component",
  "Next.js component",
  "Tailwind component",
  "framer motion component",
  "shadcn component",
  "animation",
  "example",
];
const KEYWORD_PREFIXES = ["", "animated ", "free ", "best "];

const BASE_KEYWORDS = [
  "React motion component",
  "best motion components",
  "free motion components",
  "open source motion components",
  "framer motion component",
  "best framer motion components",
  "Tailwind CSS component",
  "shadcn registry",
  "Fader UI",
];

/**
 * Long-tail keyword set for a component, generated from its name and category
 * plus any hand-tuned `keywords`. Deduped, order-stable.
 */
export function componentKeywords(
  cat: CategoryEntry,
  comp: ComponentEntry,
): string[] {
  const perName = KEYWORD_SUFFIXES.flatMap((suffix) =>
    KEYWORD_PREFIXES.map((prefix) => `${prefix}${comp.name} ${suffix}`.trim()),
  );
  return Array.from(
    new Set([
      comp.name,
      ...perName,
      ...(comp.keywords ?? []),
      cat.name,
      ...BASE_KEYWORDS,
    ]),
  );
}

/** Trim text to `limit` chars on a word boundary, for fixed-size surfaces
 * like the OG image where overflow would clip or overrun the layout. */
export function clampText(text: string, limit: number): string {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= limit) return s;
  return `${s.slice(0, limit - 1).replace(/[\s,;:—-]+\S*$/, "")}…`;
}

/** Site-wide WebSite, Organization and SoftwareSourceCode. Rendered once in the root layout. */
export function siteJsonLd(): JsonLdSchema[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE}/#org` },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE}/#org`,
      name: SITE_NAME,
      url: SITE,
      slogan: SITE_TAGLINE,
      logo: abs("/mark.png"),
    },
    // A library of source you copy, not an app you install. SoftwareApplication
    // made Google ask for ratings Fader UI doesn't have and rejected `slogan`.
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      "@id": `${SITE}/#code`,
      name: SITE_NAME,
      alternateName: "Fader UI motion components",
      description: SITE_DESCRIPTION,
      url: SITE,
      codeRepository: "https://github.com/afif1400/faderui",
      license: "https://github.com/afif1400/faderui/blob/master/LICENSE",
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      isAccessibleForFree: true,
      author: { "@type": "Organization", name: AUTHOR, url: SITE },
      publisher: { "@id": `${SITE}/#org` },
    },
  ];
}

type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLdSchema {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: abs(c.path),
    })),
  };
}

type DocsArticleJsonLdOptions = {
  path: string;
  headline: string;
  description: string;
  image: string;
  datePublished: string;
  dateModified: string;
  about?: string[];
};

/** Documentation guide: TechArticle metadata with stable site authorship. */
export function docsArticleJsonLd({
  path,
  headline,
  description,
  image,
  datePublished,
  dateModified,
  about,
}: DocsArticleJsonLdOptions): JsonLdSchema {
  const url = abs(path);
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#article`,
    headline,
    description,
    url,
    image: abs(image),
    inLanguage: "en",
    isPartOf: { "@id": `${SITE}/#website` },
    datePublished,
    dateModified,
    author: { "@type": "Organization", name: AUTHOR, url: SITE },
    publisher: { "@id": `${SITE}/#org` },
    ...(about?.length
      ? { about: about.map((name) => ({ "@type": "Thing", name })) }
      : {}),
  };
}

/**
 * Per-component page: SoftwareSourceCode + TechArticle. `headline` and
 * `description` are the page's search copy.
 */
export function componentJsonLd(
  cat: CategoryEntry,
  comp: ComponentEntry,
  {
    headline,
    description,
  }: {
    headline: string;
    description: string;
  },
): JsonLdSchema {
  const url = abs(componentPath(cat.slug, comp.slug));
  const dates = componentDates(cat.slug, comp.slug);
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#article`,
    headline,
    name: comp.name,
    description,
    url,
    image: abs(ogImagePath("component", comp.slug)),
    inLanguage: "en",
    isPartOf: { "@id": `${SITE}/#website` },
    datePublished: dates.publishedAt,
    dateModified: dates.updatedAt,
    author: { "@type": "Organization", name: AUTHOR, url: SITE },
    publisher: { "@id": `${SITE}/#org` },
    about: {
      "@type": "SoftwareSourceCode",
      name: comp.name,
      description: comp.guide?.seo.description ?? comp.description,
      codeRepository: "https://github.com/afif1400/faderui",
      license: "https://github.com/afif1400/faderui/blob/master/LICENSE",
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      codeSampleType: "full (compile ready)",
    },
  };
}

/** FAQPage for the questions in a component's About section. */
export function faqJsonLd(path: string, faq: ComponentFaq[]): JsonLdSchema {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${abs(path)}#faq`,
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** Category landing page: CollectionPage listing its components. */
export function categoryJsonLd(cat: CategoryEntry): JsonLdSchema {
  const url = abs(categoryPath(cat.slug));
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    name: `${cat.name} · ${SITE_NAME}`,
    description: cat.description,
    url,
    inLanguage: "en",
    isPartOf: { "@id": `${SITE}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: cat.components.length,
      itemListElement: cat.components.map((comp, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: comp.name,
        url: abs(componentPath(cat.slug, comp.slug)),
      })),
    },
  };
}

export type RelatedComponent = {
  category: string;
  slug: string;
  name: string;
  description: string;
  badge?: "new";
  launchedAt?: string;
};

/**
 * Interaction families used to give related links a stronger signal than
 * generic words such as "animated" or "component" can provide.
 */
const RELATED_FAMILIES: readonly (readonly string[])[] = [
  ["button", "switch", "input", "inline-edit", "select", "checkbox", "radio", "slider", "toggle"],
  ["tabs", "segmented-control", "navigation-menu", "menubar", "pagination", "toolbar", "floating-dock"],
  ["dialog", "alert-dialog", "drawer", "popover", "hover-card", "tooltip", "toast", "notification-stack"],
  ["menu", "trigger-menu", "command", "combobox", "autocomplete", "listbox"],
  ["calendar", "date-input", "date-picker", "time-input", "color-picker"],
  ["accordion", "collapsible", "scroll-area", "resizable", "separator", "tree", "data-table", "sortable-list"],
  ["progress", "meter", "timeline", "stepper", "avatar", "image-cropper", "file-input", "carousel", "waterfall"],
  ["ai-prompt-input", "reasoning-trace", "tool-call-card", "streaming-text", "artifact-split-view"],
];

const RELATED_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "animated",
  "animation",
  "component",
  "components",
  "for",
  "from",
  "motion",
  "of",
  "on",
  "or",
  "react",
  "the",
  "to",
  "with",
]);

function relatedTokens(component: ComponentEntry): Set<string> {
  const text = [
    component.slug,
    component.name,
    component.description,
    ...(component.keywords ?? []),
  ].join(" ");

  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 2 && !RELATED_STOP_WORDS.has(token)),
  );
}

function relatedScore(current: ComponentEntry, candidate: ComponentEntry) {
  const currentTokens = relatedTokens(current);
  const candidateTokens = relatedTokens(candidate);
  let score = 0;

  for (const token of currentTokens) {
    if (candidateTokens.has(token)) score += 1;
  }

  for (const family of RELATED_FAMILIES) {
    if (family.includes(current.slug) && family.includes(candidate.slug)) {
      score += 12;
    }
  }

  return score;
}

/**
 * Related components for internal cross-linking. Ranks same-category siblings
 * by interaction family and copy similarity, then uses circular catalog order
 * as a page-specific tie-breaker. Cross-category items only fill short lists.
 */
export function relatedComponents(
  categorySlug: string,
  slug: string,
  limit = 4,
): RelatedComponent[] {
  const cat = registry.find((c) => c.slug === categorySlug);
  const components = cat?.components ?? [];
  const currentIndex = components.findIndex((component) => component.slug === slug);
  const current = components[currentIndex];
  const siblingCount = components.length;
  const siblings = components
    .map((component, index) => ({
      component,
      score: current ? relatedScore(current, component) : 0,
      distance:
        currentIndex < 0
          ? index
          : (index - currentIndex + siblingCount) % siblingCount,
    }))
    .filter(({ component }) => component.slug !== slug)
    .sort((a, b) => b.score - a.score || a.distance - b.distance)
    .map(({ component }) => toRelated(categorySlug, component));

  if (siblings.length >= limit) return siblings.slice(0, limit);

  const rest = allComponents()
    .filter((c) => c.category.slug !== categorySlug)
    .map((c) => toRelated(c.category.slug, c));

  return [...siblings, ...rest].slice(0, limit);
}

function toRelated(categorySlug: string, c: ComponentEntry): RelatedComponent {
  return {
    category: categorySlug,
    slug: c.slug,
    name: c.name,
    description: c.description,
    badge: c.badge,
    launchedAt: c.launchedAt,
  };
}
