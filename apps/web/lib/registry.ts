import { catalogByCategory } from "@/lib/catalog";
import type {
  ComponentCredit,
  ComponentEntry,
  ComponentExample,
} from "@/lib/catalog/types";

export type { ComponentCredit, ComponentEntry, ComponentExample };

/** An example with its own install slug. */
export type InstallableExample = ComponentExample & { installSlug: string };

export function isInstallable(example: ComponentExample): example is InstallableExample {
  return Boolean(example.installSlug);
}

export type CategoryEntry = {
  slug: string;
  name: string;
  description: string;
  components: ComponentEntry[];
};

/**
 * Categories whose items install as `registry:block`.
 */
export const BLOCK_CATEGORIES: string[] = [];

export const registry: CategoryEntry[] = [
  {
    slug: "components",
    name: "Components",
    description:
      "Animated, agent-operable React components built on UI SDK and styled with Tailwind CSS. Each one installs as source you own through the shadcn CLI.",
    components: catalogByCategory.components.map((item) => item.entry),
  },
  {
    slug: "micro-interactions",
    name: "Micro-interactions",
    description:
      "Focused animated moments for common interface actions, copied into your project as source with keyboard and reduced-motion support.",
    components: catalogByCategory["micro-interactions"].map((item) => item.entry),
  },
  {
    slug: "sounds",
    name: "Sounds",
    description:
      "Synthesized Web Audio tactile sound presets with zero audio files, wired to an opt-in hook and global mute/volume provider.",
    components: catalogByCategory.sounds.map((item) => item.entry),
  },
];

export function findCategory(slug: string) {
  return registry.find((c) => c.slug === slug);
}

export function findComponent(categorySlug: string, slug: string) {
  return findCategory(categorySlug)?.components.find((c) => c.slug === slug);
}

export function allComponents() {
  return registry.flatMap((c) =>
    c.components.map((comp) => ({ ...comp, category: c })),
  );
}

/**
 * Every slug that installs: a page's examples when any has its own
 * `installSlug`, otherwise the page itself.
 */
export const INSTALL_SLUGS = registry.flatMap((c) =>
  c.components.flatMap((comp) => {
    const variants = (comp.examples ?? []).flatMap((e) =>
      e.installSlug ? [e.installSlug] : [],
    );
    return variants.length ? variants : [comp.slug];
  }),
);

/** Total installable targets. */
export const INSTALLABLE_COUNT = INSTALL_SLUGS.length;
