import { defineCatalogItem } from "@/lib/catalog/types";

export const whooshSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "whoosh",
    name: "Whoosh",
    description: "Sculpted aerodynamic sweep for route transitions, drawers, and swipe gestures.",
    file: "lib/sounds/whoosh.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["whoosh sound", "swipe sound", "transition audio", "web audio whoosh"],
  },
  summary: "Sculpted aerodynamic sweep for transitions and swipe gestures.",
  seo: {
    title: "Whoosh Sound",
    description: "Zero-dependency Web Audio aerodynamic whoosh preset for React page transitions, drawers, and swipes.",
  },
  about: {
    overview: "Staggers two overlapping bandpass noise bands (950 Hz and 2.1 kHz) over a rising low-pass sine body to synthesize an airy sweep with zero audio files.",
    useWhen: [
      "Swipe-to-dismiss cards, carousel flings, and large view transitions.",
      "Sending a message or archiving an item with directional momentum.",
    ],
    accessibility: "Keep transition sweeps optional and modest in volume so frequent navigation stays comfortable.",
    faq: [
      {
        question: "Does whooshSound download a noise sample?",
        answer: "No. The engine generates a deterministic noise buffer once per AudioContext in memory.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
