import { defineCatalogItem } from "@/lib/catalog/types";

export const rollingCounterMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "rolling-counter",
    name: "Rolling Counter",
    description:
      "Spring-driven odometer digit ticker supporting prefix, suffix, and custom formatters with an accessible reduced-motion fallback.",
    file: "components/micro/rolling-counter.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["rolling counter", "number ticker", "odometer", "micro interaction"],
  },
  summary: "Spring-driven odometer digit ticker with prefix, suffix, and format support.",
  seo: {
    title: "Rolling Counter",
    description:
      "Animated React RollingCounter micro-interaction with spring odometer digit columns, tabular numerals, custom formatting, and reduced-motion fallback.",
  },
  about: {
    overview:
      "Splits formatted numbers into fixed-height digit columns that translate smoothly along the Y axis using Fader UI swap springs, while keeping punctuation static.",
    useWhen: [
      "Live metrics, pricing toggles, cart totals, and KPI cards where numeric changes deserve clear motion cues.",
      "Counters paired with increment controls or streaming updates.",
    ],
    accessibility:
      "Hides the visual digit stacks from assistive technology with aria-hidden and exposes the complete formatted value in a single sr-only span, switching to static text under reduced motion.",
    faq: [
      {
        question: "How are currency symbols or percentages formatted?",
        answer:
          "Pass prefix and suffix props for quick decoration, or pass a custom format function for full Intl formatting control.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
