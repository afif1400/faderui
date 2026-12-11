import { defineCatalogItem } from "@/lib/catalog/types";

export const collapsibleMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "collapsible",
    name: "Collapsible",
    description:
      "Animated single disclosure panel built on UI SDK with measured height and opacity motion, rotating chevron, keepMounted support, and opt-in sound.",
    file: "components/ui/collapsible.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["collapsible", "disclosure", "expandable panel", "toggle section", "ui sdk collapsible"],
  },
  summary: "Animated single disclosure panel with smooth height motion and opt-in sound.",
  seo: {
    title: "Collapsible",
    description:
      "Animated React Collapsible built on @ui-sdk/react with measured height transitions, rotating chevron, keepMounted support, and opt-in sound.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/collapsible to animate a single disclosure panel's measured height and opacity on Fader UI's accordion spring. Ships with card and plain variants, controlled or uncontrolled state, and opt-in tactile sound.",
    useWhen: [
      "Revealing optional form fields, release notes, or secondary details behind one trigger.",
      "Preserving form input drafts across collapse and expand cycles via keepMounted.",
    ],
    accessibility:
      "Implements the WAI-ARIA disclosure pattern with aria-expanded and aria-controls on a native button, Enter/Space toggling, focus return when closing from inside the panel, and reduced-motion snapping.",
    faq: [
      {
        question: "When should I use Collapsible instead of Accordion?",
        answer: "Use Collapsible for a standalone expandable section; use Accordion when grouping related sections under shared single- or multi-expand state.",
      },
      {
        question: "How do I keep form inputs mounted while collapsed?",
        answer: "Pass keepMounted on CollapsiblePanel so hidden content remains in the DOM without entering the tab order.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
