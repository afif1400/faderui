import { defineCatalogItem } from "@/lib/catalog/types";

export const stepUpSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "step-up",
    name: "Step Up",
    description: "Crisp ascending increment cue for steppers, counters, and zoom-in actions.",
    file: "lib/sounds/step-up.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["step up sound", "increment sound", "stepper audio", "web audio increment"],
  },
  summary: "Crisp ascending increment cue for steppers and counters.",
  seo: {
    title: "Step Up Sound",
    description: "Synthesized Web Audio ascending increment preset for React number steppers, counters, and zoom controls.",
  },
  about: {
    overview: "Pairs a tight 3.2 kHz tick with a short ascending sine glide from 520 Hz to 760 Hz so upward increments read clearly by ear.",
    useWhen: [
      "Increment buttons on quantity steppers, pagination, and zoom controls.",
      "Paired with stepDownSound for directional value adjustments.",
    ],
    accessibility: "Always communicate numeric changes through input values or ARIA live status alongside audio.",
    faq: [
      {
        question: "Can I scale pitch upward across consecutive increments?",
        answer: "Yes. Pass a small pitch multiplier such as { pitch: 1 + step * 0.03 } to play().",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
