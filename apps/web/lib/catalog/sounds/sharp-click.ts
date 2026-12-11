import { defineCatalogItem } from "@/lib/catalog/types";

export const sharpClickSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "sharp-click",
    name: "Sharp Click",
    description: "Crisp high-precision micro-switch click for toolbars, icon controls, and triggers.",
    file: "lib/sounds/sharp-click.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["sharp click", "micro switch sound", "toolbar click", "web audio click"],
  },
  summary: "Crisp micro-switch click for icon buttons and precision controls.",
  seo: {
    title: "Sharp Click Sound",
    description: "Synthesized Web Audio micro-switch click preset for React toolbars, icon buttons, and precision triggers.",
  },
  about: {
    overview: "Pairs a 4.4 kHz high-Q bandpass burst with a fast 15 ms descending triangle transient for an immediate, precision micro-switch snap.",
    useWhen: [
      "Compact toolbar buttons, icon toggles, and camera or studio triggers.",
      "Precision actions that call for a tighter, brighter transient than the default click.",
    ],
    accessibility: "Audio supplements visible button activation and focus indicators. Honor mute preferences globally with SoundProvider.",
    faq: [
      {
        question: "Can I soften sharpClickSound for secondary actions?",
        answer: "Yes. Pass { volume: 0.6, pitch: 0.9 } to play() to lower brightness and loudness without switching presets.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
