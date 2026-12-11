import { defineCatalogItem } from "@/lib/catalog/types";

export const notifySoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "notify",
    name: "Notify",
    description: "Clean bell-like ping for incoming messages, live badges, and toast arrivals.",
    file: "lib/sounds/notify.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["notification sound", "message ping", "toast sound", "web audio notify"],
  },
  summary: "Clean bell-like ping for incoming messages and toast arrivals.",
  seo: {
    title: "Notify Sound",
    description: "Synthesized Web Audio notification ping preset for React toasts, inbox badges, and chat arrivals.",
  },
  about: {
    overview: "Combines a pure 880 Hz sine fundamental, a fifth harmonic overtone at 1318.5 Hz, and a whisper-light high bandpass attack to create a clear glass-bell ping.",
    useWhen: [
      "Incoming chat messages, activity feed updates, and polite toast notifications.",
      "Background task completions that need gentle attention without interrupting focus.",
    ],
    accessibility: "Allow users to mute notifications via SoundProvider and always render visible toast or badge updates.",
    faq: [
      {
        question: "Can I lower notifySound volume for background messages?",
        answer: "Yes. Pass { volume: 0.45 } when a thread is unfocused or configure master volume on SoundProvider.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
