import { defineCatalogItem } from "@/lib/catalog/types";

export const keyPressSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "key-press",
    name: "Key Press",
    description: "Tactile mechanical keycap downstroke with bottom-out thock and housing click.",
    file: "lib/sounds/key-press.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["keyboard sound", "keycap press", "mechanical key", "web audio key"],
  },
  summary: "Mechanical keycap downstroke with bottom-out thock and click.",
  seo: {
    title: "Key Press Sound",
    description: "Zero-dependency Web Audio mechanical keycap downstroke preset for React command palettes and keypads.",
  },
  about: {
    overview: "Layers a 2.1 kHz bandpass contact transient, a damped low sine bottom-out body, and a delayed triangle housing knock to model a tactile mechanical keystroke.",
    useWhen: [
      "On-screen keypads, shortcut palettes, and interactive typing playgrounds.",
      "Pairing with keyReleaseSound on pointer down and pointer up events.",
    ],
    accessibility: "Never rely on sound alone for key entry. Pair with visible pressed states and respect SoundProvider mute settings.",
    faq: [
      {
        question: "How can I make repeated keystrokes feel natural?",
        answer: "Vary pitch slightly around 1 (for example 0.96 to 1.04) on each trigger, and drop pitch to 0.88 for larger keys like Space or Enter.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
