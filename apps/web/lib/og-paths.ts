/**
 * Social cards are PNGs rendered once at build time by scripts/build-static.ts
 * (see lib/og-cards.tsx for the list). Pages link the static file.
 */
export type OgCardKind =
  | "component"
  | "category"
  | "page"
  | "guide";

/**
 * X and other sites keep a card image by its URL. Raise this when the card
 * design changes, or they go on showing the old one.
 */
const OG_CARD_VERSION = 2;

/** Where the build writes a card. */
export function ogCardFile(kind?: OgCardKind, slug?: string) {
  return kind && slug ? `/og/cards/${kind}/${slug}.png` : "/og/cards/default.png";
}

/** The card URL that pages link. */
export function ogImagePath(kind?: OgCardKind, slug?: string) {
  return `${ogCardFile(kind, slug)}?v=${OG_CARD_VERSION}`;
}

export const DEFAULT_OG_IMAGE = ogImagePath();
