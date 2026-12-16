import { defineCatalogItem } from "@/lib/catalog/types";

export const reasoningTraceMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "reasoning-trace",
    name: "Reasoning Trace",
    description:
      "Weightless collapsible AI reasoning disclosure built on UI SDK Collapsible with sweeping thinking shimmer, soft-masked vertical hairline rail, and optional auto-collapse.",
    file: "components/ui/reasoning-trace.tsx",
    badge: "new",
    launchedAt: "2026-12-12",
    keywords: [
      "reasoning trace",
      "chain of thought",
      "ai thinking",
      "thought process",
      "agent trace",
    ],
  },
  summary: "Weightless AI reasoning disclosure with thinking shimmer and hairline rail.",
  seo: {
    title: "Reasoning Trace",
    description:
      "Animated React Reasoning Trace built on @ui-sdk/react/collapsible for AI chain-of-thought steps, thinking state, duration readouts, and opt-in sound.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/collapsible to reveal structured reasoning steps or streamed thoughts on Fader UI's accordion spring. Displays live thinking status, total and per-step timing, and exposes native disclosure actions to createAgent().",
    useWhen: [
      "Showing an assistant's intermediate reasoning steps, plan checkpoints, or tool-planning summary without cluttering the final answer.",
      "Animating height smoothly while keeping keyboard and screen-reader disclosure semantics intact.",
    ],
    accessibility:
      "Uses native WAI-ARIA disclosure semantics from @ui-sdk/react/collapsible with aria-expanded, Enter/Space toggling, semantic ordered step list markup, and reduced-motion pulse suppression.",
    faq: [
      {
        question: "Can I render freeform markdown or streamed prose instead of structured steps?",
        answer:
          "Yes. Pass children to ReasoningTrace with or without the steps array; both animate inside the measured collapsible panel.",
      },
      {
        question: "How does it behave under prefers-reduced-motion?",
        answer:
          "Spinning indicators, pulse opacity animations, and height transitions snap cleanly while preserving status icons and timing labels.",
      },
    ],
  },
  picker: [
    {
      ask: "AI thinking indicator, chain-of-thought disclosure, reasoning steps",
      install: ["reasoning-trace"],
      avoid: "Avoid plain `collapsible` or `accordion` when displaying timed AI thinking steps.",
    },
  ],
  dates: { publishedAt: "2026-12-12", updatedAt: "2026-12-16" },
});
