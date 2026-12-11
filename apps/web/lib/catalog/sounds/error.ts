import { defineCatalogItem } from "@/lib/catalog/types";

export const errorSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "error",
    name: "Error",
    description: "Understated low double-pulse cue for validation errors and blocked actions.",
    file: "lib/sounds/error.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["error sound", "validation audio", "alert sound", "web audio error"],
  },
  summary: "Understated low double-pulse cue for errors and refusals.",
  seo: {
    title: "Error Sound",
    description: "Calm zero-dependency Web Audio error cue for React validation errors and blocked actions.",
  },
  about: {
    overview: "Synthesizes two soft, low-pass filtered descending pulses so rejected inputs or failed requests register immediately without sounding abrasive.",
    useWhen: [
      "Form validation failures and rejected actions.",
      "Destructive or error toast notifications when sound feedback is enabled.",
    ],
    accessibility: "Always pair error cues with visible error copy and aria-invalid or assertive status messages.",
    faq: [
      {
        question: "Does errorSound create a new AudioContext on each call?",
        answer: "No. Every preset shares one AudioContext managed in lib/audio-context.ts.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
