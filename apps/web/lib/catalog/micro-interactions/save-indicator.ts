import { defineCatalogItem } from "@/lib/catalog/types";

export const saveIndicatorMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "save-indicator",
    name: "Save Indicator",
    description:
      "Stateful auto-save status pill transitioning cleanly across idle, saving, saved, and error states with reduced-motion-safe icon and label swaps.",
    file: "components/micro/save-indicator.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["save indicator", "autosave status", "sync pill", "micro interaction"],
  },
  summary: "Auto-save status pill transitioning across idle, saving, saved, and error.",
  seo: {
    title: "Save Indicator",
    description:
      "Animated React SaveIndicator micro-interaction for idle, saving, saved, and error auto-save states with live-region output and reduced-motion swaps.",
  },
  about: {
    overview:
      "Renders a semantic output status pill that animates icon and label transitions smoothly across persistence states using registered semantic color tokens.",
    useWhen: [
      "Document editors, settings panels, and canvas apps with background auto-save.",
      "Form headers that reassure users when drafts sync or alert them on save failure.",
    ],
    accessibility:
      "Uses a semantic output element with aria-live polite, localizes every state string via useMessages, stops spinner rotation via motion-reduce:animate-none, and swaps opacity only under reduced motion.",
    faq: [
      {
        question: "Can the copy for each state be customized?",
        answer:
          "Yes. Pass a partial labels object to override idle, saving, saved, or error text.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
