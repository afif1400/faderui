import type { ReactElement } from "react";
import { ogImage } from "@/lib/og";
import { type OgCardKind, ogImagePath } from "@/lib/og-paths";
import { allComponents, registry } from "@/lib/registry";
import { clampText } from "@/lib/seo";
import { seoPagePath, seoPages } from "@/lib/seo-pages";
import { SITE_HOST, SITE_URL } from "@/lib/site";

// The card art has room for roughly this much body text before it overflows.
const OG_DESCRIPTION_LIMIT = 120;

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
  kind?: OgCardKind;
  slug?: string;
  title: string;
  description: string;
  label: string;
  command: string;
  homepage: boolean;
};

const CATEGORY_ITEM_LABELS: Record<string, string> = {
  components: "Component",
  "micro-interactions": "Micro-interaction",
  sounds: "Sound",
};

/**
 * Every social card the site links, rendered to PNG once per build by
 * scripts/build-static.ts. Same card art as the old /api/og route.
 */
export function ogCards(): Card[] {
  const card = (
    kind: OgCardKind | undefined,
    slug: string | undefined,
    fields: Omit<Card, "path" | "kind" | "slug" | "homepage" | "description"> & {
      description: string;
    },
  ): Card => ({
    path: ogImagePath(kind, slug),
    kind,
    slug,
    homepage: !kind,
    ...fields,
    description: clampText(fields.description, OG_DESCRIPTION_LIMIT),
  });

  const guides = seoPages("guides");

  return [
    card(undefined, undefined, {
      title: "Fader UI",
      description: "Animated React UI with motion, micro-interactions, and Web Audio.",
      label: "Motion components",
      command: `npx shadcn@latest add ${SITE_URL}/r/<slug>.json`,
    }),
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

export function ogCardElement(
  card: Card,
  assets: { logoSrc: string },
): ReactElement {
  return ogImage({ ...card, ...assets });
}
