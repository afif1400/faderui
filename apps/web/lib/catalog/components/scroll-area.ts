import { defineCatalogItem } from "@/lib/catalog/types";

export const scrollAreaMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "scroll-area",
    name: "Scroll Area",
    description:
      "Custom scrollable viewport built on UI SDK with auto-hiding styled vertical and horizontal scrollbars, corner filler, and optional edge fade masks.",
    file: "components/ui/scroll-area.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["scroll area", "custom scrollbar", "edge fade", "scrollable viewport", "ui sdk scroll area"],
  },
  summary: "Custom scroll area with auto-hiding scrollbars, corner fill, and edge fades.",
  seo: {
    title: "Scroll Area",
    description:
      "React Scroll Area built on @ui-sdk/react with native scrolling, styled vertical and horizontal scrollbars, corner filler, and edge fade masks.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/scroll-area to preserve native wheel, touch, keyboard, and find-in-page scrolling while overlaying auto-hiding styled scrollbars, a corner piece, optional stick-to-end jump button, and CSS-variable edge fade masks.",
    useWhen: [
      "Containing long feeds, release logs, code tables, or chat transcripts inside fixed-height cards or panels.",
      "Indicating overflow softly along top, bottom, or horizontal edges with fade masks.",
    ],
    accessibility:
      "Keeps native viewport scrolling, automatically makes non-focusable overflowing viewports keyboard reachable, hides custom scrollbar chrome from assistive tech, and localizes the scroll-to-end button via useMessages.",
    faq: [
      {
        question: "How do I enable edge fade masks?",
        answer: "Pass fade (or fade='vertical' | 'horizontal' | 'both') on ScrollArea. Masks grow and shrink from UI SDK's overflow CSS variables.",
      },
      {
        question: "How do I keep scrollbars visible whenever content overflows?",
        answer: "Set type='auto' on ScrollArea instead of the default 'hover' mode.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
