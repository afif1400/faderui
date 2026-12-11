import { defineCatalogItem } from "@/lib/catalog/types";

export const snapSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "snap",
    name: "Snap",
    description: "Magnetic latch snap for switches, checkboxes, and locking toggles.",
    file: "lib/sounds/snap.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["switch sound", "toggle snap", "latch sound", "web audio snap"],
  },
  summary: "Magnetic latch snap for switches and locking toggles.",
  seo: {
    title: "Snap Sound",
    description: "Zero-dependency Web Audio latch snap preset for React switches, checkboxes, and toggles.",
  },
  about: {
    overview: "Combines a short upward triangle pitch glide with a crisp high-pass transient so toggling a switch feels like a physical magnetic latch.",
    useWhen: [
      "Switch toggles and binary settings where on/off state changes benefit from tactile weight.",
      "Dropping a dragged item into a locked slot.",
    ],
    accessibility: "Keep audio supplementary to visible switch state and aria-checked announcements.",
    faq: [
      {
        question: "How can I differentiate toggling on vs off?",
        answer: "Call play({ pitch: 1.05 }) when turning on and play({ pitch: 0.85 }) when turning off.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
