import { defineCatalogItem } from "@/lib/catalog/types";

export const timelineMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "timeline",
    name: "Timeline",
    description:
      "Vertical and horizontal chronological timeline isolating UI SDK's timeline primitive behind stable Fader UI props with status markers, connectors, and roving keyboard focus.",
    file: "components/ui/timeline.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["timeline", "activity feed", "milestone tracker", "order status", "ui sdk timeline"],
  },
  summary: "Vertical and horizontal timeline with status indicators and keyboard focus.",
  seo: {
    title: "Timeline",
    description:
      "Accessible React Timeline isolating @ui-sdk/react/timeline behind stable Fader UI props with vertical and horizontal layouts and status markers.",
  },
  about: {
    overview:
      "Isolates UI SDK's experimental timeline primitive behind stable Fader UI props. Renders vertical or horizontal chronological flows with complete, current, and upcoming status markers, auto-hidden terminal connectors, semantic timestamps, and content slots.",
    useWhen: [
      "Tracking deployment pipelines, order fulfillment steps, or milestone roadmaps.",
      "Displaying chronological activity feeds or changelogs with keyboard navigation between events.",
    ],
    accessibility:
      "Uses role='list' and role='listitem' (or WAI-ARIA feed/article roles when feed is set), names each event from TimelineTitle, marks the active step with aria-current='step', hides decorative markers/connectors from assistive tech, and provides single-tab-stop arrow navigation.",
    faq: [
      {
        question: "How do I switch between vertical and horizontal timelines?",
        answer: "Pass orientation='horizontal' on Timeline to arrange events in a row with Left/Right arrow navigation.",
      },
      {
        question: "Do I need to render my own check icon for complete steps?",
        answer: "No. TimelineMarker renders a check icon for status='complete' and a glowing dot for status='current' by default, while allowing custom children.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
