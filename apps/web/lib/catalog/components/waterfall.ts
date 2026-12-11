import { defineCatalogItem } from "@/lib/catalog/types";

export const waterfallMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "waterfall",
    name: "Waterfall",
    description:
      "Nested timeline waterfall isolating UI SDK's waterfall primitive with aligned multi-column treegrid rows, time-axis ticks, marks, and duration bars.",
    file: "components/ui/waterfall.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["waterfall", "trace waterfall", "network timeline", "treegrid timeline", "ui sdk waterfall"],
  },
  summary: "Nested trace and request waterfall on a shared time axis treegrid.",
  seo: {
    title: "Waterfall",
    description:
      "Accessible React Waterfall built on @ui-sdk/react displaying nested traces and network spans on a shared time axis with treegrid navigation.",
  },
  about: {
    overview:
      "Isolates UI SDK's experimental waterfall primitive behind stable Fader UI props. Renders aligned multi-column span rows, expandable child traces, round-number time ticks, milestone marks, and CSS-positioned duration bars.",
    useWhen: [
      "Visualizing browser network requests, distributed OpenTelemetry traces, or nested build pipeline steps.",
      "Comparing start times and durations across hierarchical operations on a shared zoomable time range.",
    ],
    accessibility:
      "Implements the WAI-ARIA treegrid pattern with a single tab stop, arrow-key navigation across rows and columns, Right/Left span expand and collapse, and localized spoken start/duration labels on every bar.",
    faq: [
      {
        question: "How do I add a middle metric column like duration or transfer size?",
        answer:
          "Set columns={3} on Waterfall and render a WaterfallCell between WaterfallRowHeader and WaterfallBar in each row, paired with a matching WaterfallColumnHeader.",
      },
      {
        question: "How do I zoom into a subset of the timeline?",
        answer:
          "Pass range={[startMs, endMs]} to Waterfall. Axis ticks, marks, and every row's --waterfall-start and --waterfall-size variables recalculate automatically.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A nested request trace or performance span waterfall chart",
      install: ["waterfall"],
      avoid: "Use `timeline` for chronological activity feeds and status steps.",
    },
  ],
});
