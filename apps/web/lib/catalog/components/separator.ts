import { defineCatalogItem } from "@/lib/catalog/types";

export const separatorMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "separator",
    name: "Separator",
    description:
      "Accessible horizontal or vertical dividing rule built on UI SDK with subtle or strong border tone and decorative or semantic orientation support.",
    file: "components/ui/separator.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["separator", "divider", "horizontal rule", "vertical divider", "ui sdk separator"],
  },
  summary: "Accessible horizontal or vertical separator with subtle or strong tone.",
  seo: {
    title: "Separator",
    description:
      "Accessible React Separator built on @ui-sdk/react with horizontal and vertical orientations, subtle or strong tones, and decorative mode.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/separator to divide content blocks horizontally or vertically using Fader UI's subtle border and strong border tokens. Switches cleanly between semantic role='separator' and decorative role='none'.",
    useWhen: [
      "Separating distinct sections in cards, toolbars, metadata bars, or navigation rows.",
      "Rendering purely visual rules beside labels like 'or' using the decorative prop.",
    ],
    accessibility:
      "Exposes role='separator' and aria-orientation by default so screen readers announce structural breaks, or sets role='none' when decorative is true while never entering the keyboard tab order.",
    faq: [
      {
        question: "When should I set decorative on Separator?",
        answer: "Set decorative when surrounding copy or layout already conveys the boundary so screen readers do not announce redundant separators.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
