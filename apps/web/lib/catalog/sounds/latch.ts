import { defineCatalogItem } from "@/lib/catalog/types";

export const latchSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "latch",
    name: "Latch",
    description: "Two-stage mechanical click-clack seating for locks, pins, and docked panels.",
    file: "lib/sounds/latch.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["latch sound", "lock sound", "pin sound", "web audio latch"],
  },
  summary: "Two-stage mechanical click-clack for locks, pins, and docks.",
  seo: {
    title: "Latch Sound",
    description: "Synthesized Web Audio two-stage mechanical latch preset for React locks, pins, and docked panels.",
  },
  about: {
    overview: "Sequences an initial contact click followed 26 ms later by a firmer upward-swept locking seat, giving pinned or locked controls clear physical weight.",
    useWhen: [
      "Locking a layer, pinning a sidebar, or snapping a panel into a dock.",
      "Paired with unlockSound for lock and release workflows.",
    ],
    accessibility: "Communicate locked or pinned state through visible icons and accessible labels alongside audio.",
    faq: [
      {
        question: "Does the two-stage timing block the main thread?",
        answer: "No. Both stages are scheduled on the Web Audio clock with sample-accurate offsets.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
