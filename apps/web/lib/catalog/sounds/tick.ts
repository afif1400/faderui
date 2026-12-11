import { defineCatalogItem } from "@/lib/catalog/types";

export const tickSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "tick",
    name: "Tick",
    description: "Fine mechanical detent tick for tabs, sliders, steppers, and scrubbers.",
    file: "lib/sounds/tick.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["detent sound", "slider tick", "tab sound", "web audio tick"],
  },
  summary: "Fine mechanical detent tick for tabs and stepped controls.",
  seo: {
    title: "Tick Sound",
    description: "Synthesized Web Audio mechanical tick preset for tabs, sliders, and stepped controls in React.",
  },
  about: {
    overview: "Produces a tight 8 ms high-Q filtered transient with a subtle high-frequency ping, suited for rapid stepped interactions like moving across tabs or slider stops.",
    useWhen: [
      "Tab switches, segmented controls, and stepped slider detents.",
      "Compact audio cues that fire repeatedly without feeling heavy.",
    ],
    accessibility: "Pair with standard ARIA state changes and keep audio opt-in via SoundProvider.",
    faq: [
      {
        question: "Can I vary the pitch across consecutive steps?",
        answer: "Yes. Pass { pitch: 1.05 } or scale pitch gently with step index on play().",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
