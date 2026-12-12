import { getPreview, previews } from "@/components/previews";
import { componentPath } from "@/lib/component-paths";
import { isComponentNew } from "@/lib/component-status";
import type { CategoryEntry, ComponentEntry } from "@/lib/registry";

/** The wall's category filter; each value except "all" and "ai-workbench" is a registry category slug. */
export const WALL_FILTERS = [
  "all",
  "ai-workbench",
  "components",
  "micro-interactions",
  "sounds",
] as const;
export type WallFilter = (typeof WALL_FILTERS)[number];

/** How a tile is played with: the hint in its corner. */
export type WallHint = "hover" | "press" | "pressHold" | "drag" | "type" | "scroll" | "plays" | "keys";

type WallPick = {
  category: string;
  slug: string;
  hint: WallHint;
  /** Width the preview lays out at before fitting into the card, px. */
  stage?: number;
  /** Maximum scale factor. Default: 1 (natural 1:1 scale). */
  zoom?: number;
};

/** Hand-picked visual, low-text showcase under "All" matched to 7/5, 5/7, 7/5 spans. */
const ALL: WallPick[] = [
  { category: "components", slug: "waterfall", hint: "press", stage: 540, zoom: 1 },
  { category: "micro-interactions", slug: "rolling-counter", hint: "press", stage: 320, zoom: 1 },
  { category: "micro-interactions", slug: "hold-to-confirm", hint: "pressHold", stage: 340, zoom: 1 },
  { category: "components", slug: "slider", hint: "drag", stage: 420, zoom: 1 },
  { category: "components", slug: "resizable", hint: "drag", stage: 500, zoom: 1 },
  { category: "sounds", slug: "success-chime", hint: "plays", stage: 340, zoom: 1 },
];

/** Curated picks for each category filter on the home showcase. */
const BY_CATEGORY: Record<Exclude<WallFilter, "all" | "ai-workbench">, WallPick[]> = {
  components: [
    { category: "components", slug: "segmented-control", hint: "press", stage: 360, zoom: 1 },
    { category: "components", slug: "slider", hint: "drag", stage: 380, zoom: 1 },
    { category: "components", slug: "otp-input", hint: "type", stage: 360, zoom: 1 },
    { category: "components", slug: "select", hint: "press", stage: 340, zoom: 1 },
    { category: "components", slug: "tabs", hint: "keys", stage: 400, zoom: 1 },
    { category: "components", slug: "rating", hint: "hover", stage: 340, zoom: 1 },
  ],
  "micro-interactions": [
    { category: "micro-interactions", slug: "hold-to-confirm", hint: "pressHold", stage: 340, zoom: 1 },
    { category: "micro-interactions", slug: "like-button", hint: "press", stage: 320, zoom: 1 },
    { category: "micro-interactions", slug: "expandable-search", hint: "type", stage: 360, zoom: 1 },
    { category: "micro-interactions", slug: "share-bar", hint: "press", stage: 360, zoom: 1 },
    { category: "micro-interactions", slug: "rolling-counter", hint: "press", stage: 340, zoom: 1 },
    { category: "micro-interactions", slug: "reaction-pill", hint: "press", stage: 340, zoom: 1 },
  ],
  sounds: [
    { category: "sounds", slug: "click", hint: "plays", stage: 340, zoom: 1 },
    { category: "sounds", slug: "tick", hint: "plays", stage: 340, zoom: 1 },
    { category: "sounds", slug: "snap", hint: "plays", stage: 340, zoom: 1 },
    { category: "sounds", slug: "toggle-on", hint: "plays", stage: 340, zoom: 1 },
    { category: "sounds", slug: "success-chime", hint: "plays", stage: 340, zoom: 1 },
    { category: "sounds", slug: "whoosh", hint: "plays", stage: 340, zoom: 1 },
  ],
};

const ALL_PICKS = [...ALL, ...Object.values(BY_CATEGORY).flat()];

export type WallTile = {
  key: string;
  category: string;
  name: string;
  summary: string;
  href: string;
  previewKey: string;
  hint: WallHint | null;
  stage: number | null;
  zoom: number;
  fitBox: boolean;
  isNew: boolean;
  launchedAt: string | null;
};

function findComponent(source: CategoryEntry[], category: string, slug: string) {
  return source.find((entry) => entry.slug === category)?.components.find((c) => c.slug === slug);
}

function previewKeyOf(category: string, component: ComponentEntry) {
  if (getPreview(category, component.slug)) return `${category}/${component.slug}`;
  return component.examples?.[0]?.previewKey ?? null;
}

function pickTile(source: CategoryEntry[], pick: WallPick): WallTile | null {
  const component = findComponent(source, pick.category, pick.slug);
  if (!component) return null;
  const previewKey = previewKeyOf(pick.category, component);
  if (!previewKey || !previews[previewKey]) return null;
  return {
    key: `${pick.category}/${pick.slug}`,
    category: pick.category,
    name: component.name,
    summary: component.description,
    href: componentPath(pick.category, component.slug),
    previewKey,
    hint: pick.hint,
    stage: pick.stage ?? 380,
    zoom: pick.zoom ?? 1,
    fitBox: true,
    isNew: false,
    launchedAt: null,
  };
}

/** Every component of a category as a roomy tile for its category index page. */
export function categoryTiles(category: string, components: ComponentEntry[]): WallTile[] {
  return components.flatMap((component) => {
    const previewKey = previewKeyOf(category, component);
    if (!previewKey || !previews[previewKey]) return [];
    const pick = ALL_PICKS.find((p) => p.category === category && p.slug === component.slug);
    return [
      {
        key: `${category}/${component.slug}`,
        category,
        name: component.name,
        summary: component.description,
        href: componentPath(category, component.slug),
        previewKey,
        hint: pick?.hint ?? null,
        stage: pick?.stage ?? 380,
        zoom: pick?.zoom ?? 1,
        fitBox: false,
        isNew: isComponentNew(component),
        launchedAt: component.launchedAt ?? null,
      },
    ];
  });
}

/** Curated showcase tiles for the selected home filter. */
export function wallTiles(source: CategoryEntry[], filter: WallFilter): WallTile[] {
  if (filter === "ai-workbench") return [];
  const picks = filter === "all" ? ALL : BY_CATEGORY[filter];
  return picks.flatMap((pick) => {
    const tile = pickTile(source, pick);
    return tile ? [tile] : [];
  });
}
