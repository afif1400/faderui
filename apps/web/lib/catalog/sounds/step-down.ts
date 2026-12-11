import { defineCatalogItem } from "@/lib/catalog/types";

export const stepDownSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "step-down",
    name: "Step Down",
    description: "Crisp descending decrement cue paired with step-up for steppers and counters.",
    file: "lib/sounds/step-down.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["step down sound", "decrement sound", "stepper audio", "web audio decrement"],
  },
  summary: "Crisp descending decrement cue for steppers and counters.",
  seo: {
    title: "Step Down Sound",
    description: "Synthesized Web Audio descending decrement preset for React steppers, volume controls, and zoom-out.",
  },
  about: {
    overview: "Combines a 2.4 kHz bandpass tick with a falling sine glide from 640 Hz to 420 Hz, mirroring stepUpSound in reverse for clear downward movement.",
    useWhen: [
      "Decrement buttons on quantity steppers, volume controls, and zoom-out actions.",
      "Stepping backward through carousel slides or wizard stages.",
    ],
    accessibility: "Pair with standard form values and ARIA labels so audio never carries state on its own.",
    faq: [
      {
        question: "Does stepDownSound match the loudness of stepUpSound?",
        answer: "Yes. Both share the same base gain level and envelope length so rapid up-and-down stepping feels balanced.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
