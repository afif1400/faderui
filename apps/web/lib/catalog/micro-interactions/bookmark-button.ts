import { defineCatalogItem } from "@/lib/catalog/types";

export const bookmarkButtonMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "bookmark-button",
    name: "Bookmark Button",
    description:
      "Spring bookmark ribbon toggle with controlled or uncontrolled state, optional sound cues, reduced-motion fallback, and UI SDK agent actions.",
    file: "components/micro/bookmark-button.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["bookmark button", "save toggle", "ribbon toggle", "micro interaction"],
  },
  summary: "Spring bookmark ribbon toggle with controlled state and agent actions.",
  seo: {
    title: "Bookmark Button",
    description:
      "Animated React BookmarkButton micro-interaction with spring ribbon motion, aria-pressed semantics, optional Web Audio cues, and UI SDK agent actions.",
  },
  about: {
    overview:
      "Wraps a dedicated UI SDK toggle primitive with a tactile ribbon bounce, hover-capable guards, and localized live-region feedback for saving items.",
    useWhen: [
      "Saving articles, templates, snippets, or bookmarks in cards and headers.",
      "Compact icon-only or labeled save toggles that need crisp visual confirmation.",
    ],
    accessibility:
      "Exposes aria-pressed and localized labels via useMessages, strips spatial bounce under reduced motion while keeping fill transitions, and exposes toggle and setBookmarked to UI SDK agents.",
    faq: [
      {
        question: "Can BookmarkButton sync with external state?",
        answer:
          "Yes. Pass bookmarked and onBookmarkedChange for controlled state, or defaultBookmarked for uncontrolled usage.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
