import { defineCatalogItem } from "@/lib/catalog/types";

export const keyReleaseSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "key-release",
    name: "Key Release",
    description: "Lighter upward spring return as a mechanical keycap tops out on release.",
    file: "lib/sounds/key-release.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["key up sound", "keycap release", "keyboard upstroke", "web audio key"],
  },
  summary: "Light upward spring return for mechanical keycap releases.",
  seo: {
    title: "Key Release Sound",
    description: "Synthesized Web Audio keycap upstroke preset for React keypads and interactive keyboard demos.",
  },
  about: {
    overview: "Combines a brief 3.1 kHz high-pass noise brush with a subtle rising sine ping to capture the lighter top-out snap when a keycap springs back.",
    useWhen: [
      "Completing a press-and-release pair alongside keyPressSound.",
      "Interactive virtual keyboards, PIN pads, and tactile button release cues.",
    ],
    accessibility: "Keep release audio subtle and opt-in so rapid typing never overwhelms screen readers or assistive audio.",
    faq: [
      {
        question: "Should keyReleaseSound play louder or quieter than keyPressSound?",
        answer: "Quieter. Its default base level is tuned lower than keyPressSound so downstrokes stay primary.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
