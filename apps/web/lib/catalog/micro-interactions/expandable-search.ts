import { defineCatalogItem } from "@/lib/catalog/types";

export const expandableSearchMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "expandable-search",
    name: "Expandable Search",
    description:
      "Compact search icon button that morphs into an inline search input with Escape-to-collapse, focus handoff, and UI SDK agent actions.",
    file: "components/micro/expandable-search.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["expandable search", "morphing search", "inline search", "micro interaction"],
  },
  summary: "Icon button that morphs into an inline search input with Escape collapse.",
  seo: {
    title: "Expandable Search",
    description:
      "Animated React ExpandableSearch micro-interaction that morphs smoothly with transform and opacity, supports Escape to collapse, and exposes agent actions.",
  },
  about: {
    overview:
      "Uses a UI SDK custom primitive managing open and query state while morphing between an icon trigger and an inline search bar with transform and opacity transitions.",
    useWhen: [
      "Toolbars, navigation headers, and filter strips where search should stay compact until invoked.",
      "Inline list filtering that benefits from immediate focus handoff and Escape dismissal.",
    ],
    accessibility:
      "Wires aria-expanded and aria-controls to the search field, moves focus into the input on open and back to the trigger on Escape or close, and exposes open, close, and setQuery to UI SDK agents.",
    faq: [
      {
        question: "How does ExpandableSearch avoid layout animation jank?",
        answer:
          "It animates transform scaleX and opacity inside AnimatePresence instead of interpolating width or padding.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A compact search icon button that morphs into an inline search field",
      install: ["expandable-search"],
      avoid: "Use `command` for full modal quick-jump search palettes.",
    },
  ],
});
