import { defineCatalogItem } from "@/lib/catalog/types";

export const notchSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "notch",
    name: "Notch",
    description: "Ultra-short micro-notch for dense scrubbers, rulers, and fine dial ticks.",
    file: "lib/sounds/notch.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["notch sound", "scrubber tick", "ruler tick", "web audio notch"],
  },
  summary: "Ultra-short micro-notch for dense scrubbers and fine dial ticks.",
  seo: {
    title: "Notch Sound",
    description: "Zero-dependency Web Audio micro-notch preset for React timeline scrubbers, rulers, and fine dials.",
  },
  about: {
    overview: "Emits a razor-tight 6 ms bandpass transient at 5.2 kHz and a 10 ms sine pulse so rapid scrubbing stays crisp without blurring together.",
    useWhen: [
      "Timeline scrubbers, zoom rulers, and high-resolution numeric wheels.",
      "Continuous drag feedback where ticks fire many times per second.",
    ],
    accessibility: "Throttle playback during fast keyboard or pointer scrubs and allow muting through SoundProvider.",
    faq: [
      {
        question: "Is notchSound safe to trigger rapidly while scrubbing?",
        answer: "Yes. Its 10 ms decay clears almost immediately and reuses the single shared AudioContext.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
