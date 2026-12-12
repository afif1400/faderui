import { defineCatalogItem } from "@/lib/catalog/types";

export const toolCallCardMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "tool-call-card",
    name: "Tool Call Card",
    description:
      "Expandable AI tool invocation inspector built on UI SDK Collapsible and Tabs with status pills, execution latency, and copyable Arguments and Result JSON views.",
    file: "components/ui/tool-call-card.tsx",
    badge: "new",
    launchedAt: "2026-12-12",
    keywords: [
      "tool call card",
      "mcp tool call",
      "function call ui",
      "ai tool inspector",
      "json payload card",
    ],
  },
  summary: "Expandable AI tool call card with status pill, latency, and Args/Result tabs.",
  seo: {
    title: "Tool Call Card",
    description:
      "Animated React Tool Call Card built on @ui-sdk/react Collapsible and Tabs for inspecting AI/MCP function arguments, results, errors, and latency.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/collapsible and @ui-sdk/react/tabs into a monochrome inspector card for AI function and MCP tool calls. Displays the tool name, running/success/error state, duration, and copyable JSON tabs.",
    useWhen: [
      "Displaying MCP or function-calling invocations inside an AI chat transcript or agent execution log.",
      "Letting developers inspect raw JSON inputs, outputs, and errors without leaving the conversation flow.",
    ],
    accessibility:
      "Combines WAI-ARIA disclosure and tablist patterns with arrow-key tab switching, localized copy labels via useMessages, and high-contrast error framing.",
    faq: [
      {
        question: "How do I display a failed tool invocation?",
        answer:
          "Pass status=\"error\" along with an error message string; the status badge turns destructive and the Result tab highlights the error payload.",
      },
      {
        question: "Does it accept plain strings as well as JSON objects?",
        answer:
          "Yes. Both args and result accept any JSON-serializable object (pretty-printed automatically) or a preformatted string.",
      },
    ],
  },
  picker: [
    {
      ask: "AI tool call inspector, MCP call card, function call args and result viewer",
      install: ["tool-call-card"],
      avoid: "Avoid hand-building nested `collapsible` and `tabs` for tool call payloads.",
    },
  ],
  dates: { publishedAt: "2026-12-12", updatedAt: "2026-12-12" },
});
