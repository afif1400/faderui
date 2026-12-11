import { defineCatalogItem } from "@/lib/catalog/types";

export const accordionMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "accordion",
    name: "Accordion",
    description:
      "Animated single- or multi-expand accordion built on UI SDK with spring height and opacity panel motion, rotating chevron, arrow-key focus, and opt-in sound.",
    file: "components/ui/accordion.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["accordion", "disclosure list", "faq accordion", "expandable panels", "ui sdk accordion"],
  },
  summary: "Animated single- or multi-expand accordion with spring height motion and sound.",
  seo: {
    title: "Accordion",
    description:
      "Animated React Accordion built on @ui-sdk/react with smooth height transitions, rotating chevron, arrow-key focus, and opt-in sound.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/accordion with measured height and opacity transitions on Fader UI's accordion spring. Supports bordered, separated, and flush variants, single or multiple expansion, and opt-in tactile tick sound.",
    useWhen: [
      "Organizing FAQs, settings categories, or dense reference sections that expand in place.",
      "Allowing users to compare multiple open sections at once with the multiple prop.",
    ],
    accessibility:
      "Implements WAI-ARIA accordion headings and disclosure buttons with Enter/Space toggling, Tab and Up/Down/Home/End trigger focus navigation, keepMounted and hiddenUntilFound options, and reduced-motion snapping.",
    faq: [
      {
        question: "How do I allow multiple items to stay open at once?",
        answer: "Pass multiple on the root Accordion component so expanding one item leaves other open items untouched.",
      },
      {
        question: "How do I disable the automatic chevron icon?",
        answer: "Pass showIndicator={false} on AccordionTrigger when rendering a custom icon or toggle indicator.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A stacked list of expandable FAQ or settings sections",
      install: ["accordion"],
      avoid: "Use `collapsible` for a single standalone disclosure section.",
    },
  ],
});
