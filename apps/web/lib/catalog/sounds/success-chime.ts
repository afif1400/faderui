import { defineCatalogItem } from "@/lib/catalog/types";

export const successChimeSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "success-chime",
    name: "Success Chime",
    description: "Luminous three-note major triad arpeggio for milestones and completed flows.",
    file: "lib/sounds/success-chime.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["success chime", "completion sound", "milestone audio", "web audio chime"],
  },
  summary: "Luminous three-note major triad arpeggio for completed flows.",
  seo: {
    title: "Success Chime Sound",
    description: "Synthesized Web Audio three-note success chime for React checkouts, publishes, and completed workflows.",
  },
  about: {
    overview: "Arpeggiates a C major triad across pure sines and a low-pass filtered triangle bloom with a gentle octave shimmer, marking key completions warmly.",
    useWhen: [
      "Order confirmations, published deployments, and multi-step onboarding completions.",
      "Celebratory success banners where a richer cue fits better than the shorter confirmSound.",
    ],
    accessibility: "Always accompany success chimes with visible confirmation copy and an ARIA status region.",
    faq: [
      {
        question: "When should I choose successChimeSound instead of confirmSound?",
        answer: "Use confirmSound for frequent actions like copying or saving, and reserve successChimeSound for major flow completions.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A bright two-note Web Audio success chime for completed tasks",
      install: ["success-chime"],
      avoid: "Use `confirm` for subtle single confirmations and `notify` for neutral alerts.",
    },
  ],
});
