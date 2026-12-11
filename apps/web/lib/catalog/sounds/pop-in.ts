import { defineCatalogItem } from "@/lib/catalog/types";

export const popInSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "pop-in",
    name: "Pop In",
    description: "Elastic upward bubble pop for emerging popovers, menus, and floating cards.",
    file: "lib/sounds/pop-in.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["pop in sound", "popover open", "bubble pop", "web audio pop"],
  },
  summary: "Elastic upward bubble pop for opening popovers and menus.",
  seo: {
    title: "Pop In Sound",
    description: "Synthesized Web Audio upward pop preset for React popovers, dropdown menus, and floating panels.",
  },
  about: {
    overview: "Sweeps a clean sine wave upward from 260 Hz to 620 Hz with a tiny 2.2 kHz bandpass pop at the crest, matching spring-scaled surface entrances.",
    useWhen: [
      "Opening popovers, context menus, emoji pickers, and floating action cards.",
      "Paired with popOutSound for matched surface entrance and exit feedback.",
    ],
    accessibility: "Audio accompanies focus entry and ARIA expanded state; avoid firing on hover-only tooltips unless explicitly opted in.",
    faq: [
      {
        question: "How can I scale popInSound for smaller overlays like badges or tooltips?",
        answer: "Pass a higher pitch such as { pitch: 1.18, volume: 0.7 } so smaller surfaces sound lighter.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
