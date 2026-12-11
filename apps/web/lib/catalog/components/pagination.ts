import { defineCatalogItem } from "@/lib/catalog/types";

export const paginationMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "pagination",
    name: "Pagination",
    description:
      "Accessible page navigation landmark built on UI SDK with previous, next, first, last, ellipsis gaps, router links, and tactile press feedback.",
    file: "components/ui/pagination.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["pagination", "pager", "page navigation", "ui sdk pagination"],
  },
  summary: "Accessible page navigation with localized steps, gaps, and press feedback.",
  seo: {
    title: "Pagination",
    description:
      "Animated React Pagination built on @ui-sdk/react with sibling and boundary ranges, router link support, localized labels, and tactile press feedback.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/pagination with localized navigation and step labels, tactile press springs, opt-in tick audio, and stable range layouts that avoid control shifting.",
    useWhen: [
      "Paginated data tables, search result lists, and multi-page archives with fixed or total-derived page counts.",
      "URL-backed collections where page items render as standard anchors or router links via getHref.",
    ],
    accessibility:
      "Renders a named navigation landmark with a semantic list, marks the active page with aria-current='page', hides ellipses from assistive tech, and keeps boundary step buttons focusable with aria-disabled.",
    faq: [
      {
        question: "How do I render real links instead of buttons for each page?",
        answer:
          "Pass a getHref callback such as (page) => '?page=' + page to Pagination so every page item and step renders as an anchor element that preserves modifier clicks and works with SSR.",
      },
      {
        question: "Can Pagination compute pageCount automatically from total items?",
        answer:
          "Yes. Pass total and pageSize instead of pageCount, and Pagination computes the clamped range automatically.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
