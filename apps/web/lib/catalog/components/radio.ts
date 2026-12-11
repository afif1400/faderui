import { defineCatalogItem } from "@/lib/catalog/types";

export const radioMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "radio",
    name: "Radio",
    description:
      "Animated radio group built on UI SDK with spring dot indicator, roving arrow-key navigation, form submission, and optional tick audio.",
    file: "components/ui/radio.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["radio", "radio group", "choice cards", "single select", "ui sdk radio"],
  },
  summary: "Radio group with spring dot reveal, roving arrows, and optional tick.",
  seo: {
    title: "Radio",
    description:
      "Animated React Radio and RadioGroup built on @ui-sdk/react with roving arrow navigation, form validation, and reduced-motion safety.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/radio with press-spring feedback and a swap-spring selection dot. Supports vertical or horizontal layouts, card-wrapped choices, read-only browsing, and native form validation.",
    useWhen: [
      "Mutually exclusive choices such as shipping speeds, billing periods, or motion profiles where all options stay visible.",
      "Rich choice cards styled via :has([data-checked]) inside a form or Field.",
    ],
    accessibility:
      "Implements the WAI-ARIA radio group pattern with a single tab stop, arrow-key selection that skips disabled options, hidden native radio inputs for forms, and reduced-motion indicator fallback.",
    faq: [
      {
        question: "How do I lay out radios horizontally?",
        answer: "Pass orientation='horizontal' to RadioGroup to arrange options in a wrapping horizontal row.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
