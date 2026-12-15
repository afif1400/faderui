import type { ReactElement } from "react";
import { homeCard, itemCard, type OgContent } from "@/lib/og";
import { type OgCardKind, ogCardFile } from "@/lib/og-paths";
import { allComponents, registry } from "@/lib/registry";
import { clampText } from "@/lib/seo";
import { seoPagePath, seoPages } from "@/lib/seo-pages";
import { SITE_HOST, SITE_URL } from "@/lib/site";

// The card art has room for roughly this much body text before it overflows.
const OG_DESCRIPTION_LIMIT = 180;

const PAGE_CARDS = {
  guides: {
    title: "Animated UI, built step by step",
    description:
      "Walkthroughs that build a familiar piece of animated React UI, then show the Fader UI version.",
    label: "Guides",
    command: `${SITE_HOST}/guides`,
  },
} as const;

type Card = {
  /** Published path, e.g. /og/cards/component/button.png. */
  path: string;
  /** Left out for the home card, whose text is fixed. */
  content?: OgContent;
};

const CATEGORY_ITEM_LABELS: Record<string, string> = {
  components: "Component",
  "micro-interactions": "Micro-interaction",
  sounds: "Sound",
};

/**
 * Every social card the site links, rendered to PNG once per build by
 * scripts/build-static.ts.
 */
export function ogCards(): Card[] {
  const card = (kind: OgCardKind, slug: string, content: OgContent): Card => ({
    path: ogCardFile(kind, slug),
    content: { ...content, description: clampText(content.description, OG_DESCRIPTION_LIMIT) },
  });

  const guides = seoPages("guides");

  return [
    { path: ogCardFile() },
    ...allComponents().map((component) =>
      card("component", component.slug, {
        title: component.name,
        description: component.description,
        label: CATEGORY_ITEM_LABELS[component.category.slug] ?? "Component",
        command: `npx shadcn@latest add ${SITE_URL}/r/${component.slug}.json`,
      }),
    ),
    ...registry.map((category) =>
      card("category", category.slug, {
        title: category.name,
        description: category.description,
        label: category.name,
        command: `npx shadcn@latest add ${SITE_URL}/r/<slug>.json`,
      }),
    ),
    ...(guides.length
      ? Object.entries(PAGE_CARDS).map(([slug, page]) => card("page", slug, page))
      : []),
    ...guides.map((page) =>
      card("guide", page.slug, {
        title: page.heading,
        description: page.description,
        label: "Guide",
        command: `${SITE_HOST}${seoPagePath("guides", page.slug)}`,
      }),
    ),
  ];
}

export function ogCardElement(card: Card, backdrop: string): ReactElement {
  return card.content ? itemCard(card.content, backdrop) : homeCard(backdrop);
}
