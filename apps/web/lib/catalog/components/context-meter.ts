import { defineCatalogItem } from "@/lib/catalog/types";

export const contextMeterMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "context-meter",
    name: "Context Meter",
    description:
      "Compact ring or bar showing how much of a model's context window is used, split by system, files, messages and tools, with a breakdown on hover, focus and tap, warning and full tones in words and icons, an optional Compact action, and figures agents can read.",
    file: "components/ui/context-meter.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["context window meter", "token usage", "llm context", "compact context", "token budget"],
  },
  summary: "Context window usage as a ring or bar, with a breakdown and a Compact action.",
  seo: {
    title: "Context Meter",
    description:
      "React context window meter for AI chat apps: token usage by source, a hover and tap breakdown, warning and full tones, a Compact action, and agent-readable figures.",
  },
  about: {
    overview:
      "Context Meter tells a person how full the model's context window is before it starts forgetting. A small ring, or a short bar, is split into the system prompt, files, messages and tools, each a step lighter than the last, and the figure beside it rolls as the window fills. Resting on it, focusing it or tapping it opens a breakdown with the tokens of each source and what is left. Near the limit it turns to a warning tone with an icon and the words Nearly full; at the limit the track breaks up and it says Full. Pass onCompact and the breakdown offers a Compact button that waits for your app and says if it failed.",
    useWhen: [
      "Long chats and coding sessions where the window fills up and older turns get summarized or dropped.",
      "Agent consoles that show what is filling the window, such as large files or tool output.",
    ],
    accessibility:
      "The meter is a group named Context, and its button reads the share in words, with the tone when it is not plain, such as Context: 85% used, Nearly full. The ring, the bar and the icons are hidden from screen readers. A polite status says when the tone changes and when compacting starts, ends or fails, not on every new count. The breakdown opens on keyboard focus without moving focus, and Tab reaches the Compact button. Under reduced motion the ring and figures change at once.",
    faq: [
      {
        question: "What does an agent read?",
        answer:
          "The meter's own entry holds used, limit, the share in percent, the tone, the breakdown with each source's tokens and the free space, and whether it is compacting. Used tokens that no source accounts for show as Other.",
      },
      {
        question: "Can an agent compact the context?",
        answer:
          "Only when you pass onCompact; then the entry offers a compact action that waits for your promise and fails with a clear reason if it rejects. Without onCompact, or while disabled, the meter offers no action at all.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "how full an AI model's context window is, token usage",
      install: ["context-meter"],
      avoid: "Use `progress` for a task that moves toward done and `meter` for other measured amounts.",
    },
  ],
});
