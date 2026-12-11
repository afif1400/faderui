import { defineCatalogItem } from "@/lib/catalog/types";

export const spotlightCardMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "spotlight-card",
    name: "Spotlight Card",
    description:
      "Subtle pointer-tracked radial surface highlight card guarded by hover-capability detection and reduced-motion preferences.",
    file: "components/micro/spotlight-card.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["spotlight card", "pointer highlight", "hover glow card", "micro interaction"],
  },
  summary: "Pointer-tracked surface highlight card guarded for touch and reduced motion.",
  seo: {
    title: "Spotlight Card",
    description:
      "Subtle React SpotlightCard micro-interaction with MotionValue radial pointer tracking, registered theme tones, and automatic touch and reduced-motion guards.",
  },
  about: {
    overview:
      "Drives a radial gradient highlight from Motion values without React re-renders on pointermove, tinted strictly with registered Fader UI theme tokens.",
    useWhen: [
      "Feature grids, pricing tiers, and interactive showcase cards on pointer-capable devices.",
      "Subtle surface polish that stays calm and unobtrusive without obscuring text contrast.",
    ],
    accessibility:
      "Disables pointer tracking automatically on touch devices via useHoverCapable and under reduced motion via useReducedMotion, keeping all inner controls untouched in the tab order.",
    faq: [
      {
        question: "Does moving the pointer inside SpotlightCard trigger React re-renders?",
        answer:
          "No. Pointer coordinates flow through Motion values and useMotionTemplate directly into the highlight layer style.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
