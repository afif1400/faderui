import { defineCatalogItem } from "@/lib/catalog/types";

export const thinkingIndicatorMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "thinking-indicator",
    name: "Thinking Indicator",
    description:
      "Stand-in for an AI reply that has not started: a calm orbit, a label that swaps as the work changes, elapsed time after a delay, and a hand-over to the first words that keeps the message still.",
    file: "components/ui/thinking-indicator.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["thinking indicator", "ai typing indicator", "assistant loading", "agent working status", "elapsed time"],
  },
  summary: "Stand-in for a reply not yet started, with a changing label and elapsed time.",
  seo: {
    title: "Thinking Indicator",
    description:
      "React Thinking Indicator for AI chat: a calm orbit, labels like Reading 3 files that swap smoothly, elapsed time after a delay, and a hand-over to the reply.",
  },
  about: {
    overview:
      "Thinking Indicator holds the place of a reply while the assistant works. A small core breathes while a satellite circles it on a tilted orbit and passes behind it. The label can change, such as Reading 3 files then Checking totals, and each new one rises in as the old one lifts away. Pass startedAt and the elapsed time appears after a delay you choose. Set done when the first words arrive: the indicator fades over the reply's first line, which takes the same height, so nothing below moves.",
    useWhen: [
      "An assistant turn between the question and the first streamed words.",
      "Agent work that runs in named stages, where the person wants to see what is happening and for how long.",
    ],
    accessibility:
      "The indicator is a status region that says only its label, once for each new label. The elapsed time is shown but never read out as it ticks. Under reduced motion the orbit holds still mid-turn and the label still says what is happening.",
    faq: [
      {
        question: "How is it different from Spinner and Reasoning Trace?",
        answer:
          "Spinner is a generic loader for any wait. Reasoning Trace shows the reasoning text itself once it exists. Thinking Indicator is for the moment before any reply text, with a label for the stage and a clock.",
      },
      {
        question: "What does an agent read?",
        answer:
          "Its own entry, named by the current label, with elapsed in whole seconds, or null without startedAt. There is nothing to operate, so it lists no actions.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "the thinking or typing state before an AI reply starts",
      install: ["thinking-indicator"],
      avoid: "Use `reasoning-trace` to show the steps of the thinking and `spinner` for loading outside a chat.",
    },
  ],
});
