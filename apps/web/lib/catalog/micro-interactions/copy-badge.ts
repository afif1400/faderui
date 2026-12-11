import { defineCatalogItem } from "@/lib/catalog/types";

export const copyBadgeMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "copy-badge",
    name: "Copy Badge",
    description:
      "Compact inline code and token chip that copies on click with a spring Copy-to-Check morph, live-region confirmation, and UI SDK agent action.",
    file: "components/micro/copy-badge.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["copy badge", "inline code chip", "token copy", "micro interaction"],
  },
  summary: "Inline code chip that copies on click with spring icon morph and live region.",
  seo: {
    title: "Copy Badge",
    description:
      "Animated React CopyBadge micro-interaction for inline IDs, tokens, and snippets with spring Copy-to-Check morph, optional sound, and agent copy action.",
  },
  about: {
    overview:
      "Pairs a focused UI SDK clipboard primitive with compact monospace styling so tokens, commit SHAs, and environment keys copy cleanly in one tap.",
    useWhen: [
      "Displaying API keys, commit hashes, package names, or order IDs inline within tables and headers.",
      "Compact metadata chips where a full button would feel heavy.",
    ],
    accessibility:
      "Renders a native button with localized copy aria-label via useMessages, announces completion via aria-live polite, strips scale and blur under reduced motion, and exposes the copy action to UI SDK agents.",
    faq: [
      {
        question: "Can the visible text differ from the copied value?",
        answer:
          "Yes. Pass label to show a shortened token or friendly slug while copying the full value string.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
