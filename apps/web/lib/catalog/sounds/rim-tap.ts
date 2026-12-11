import { defineCatalogItem } from "@/lib/catalog/types";

export const rimTapSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "rim-tap",
    name: "Rim Tap",
    description: "Hollow wooden rim knock for selection chips, edge bumps, and compact taps.",
    file: "lib/sounds/rim-tap.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["rim tap", "wood knock sound", "chip click", "web audio knock"],
  },
  summary: "Hollow wooden rim knock for chips, tags, and compact taps.",
  seo: {
    title: "Rim Tap Sound",
    description: "Zero-dependency Web Audio hollow rim tap preset for React chips, tags, and tactile edge feedback.",
  },
  about: {
    overview: "Uses a resonant high-Q 1.65 kHz bandpass burst paired with a clean 690 Hz to 490 Hz sine drop to evoke a crisp, hollow rim knock.",
    useWhen: [
      "Filter chips, tag pills, and lightweight selection controls.",
      "Boundary bump feedback when a control reaches its minimum or maximum edge.",
    ],
    accessibility: "Always reflect selection or boundary state visually and in ARIA attributes alongside audio cues.",
    faq: [
      {
        question: "Does rimTapSound require any external audio samples?",
        answer: "No. Both the resonant transient and hollow body are synthesized in real time via Web Audio.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
