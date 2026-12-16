import { defineCatalogItem } from "@/lib/catalog/types";

export const streamingTextMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "streaming-text",
    name: "Streaming Text",
    description:
      "Streaming Markdown and token reveal with zero-flicker incomplete syntax handling, blur-in arrival, Speed fader pacing, reduced-motion fallback, and UI SDK agent actions.",
    file: "components/ui/streaming-text.tsx",
    badge: "new",
    launchedAt: "2026-12-12",
    keywords: [
      "streaming text",
      "streaming markdown",
      "token reveal",
      "ai response stream",
      "llm streaming ui",
    ],
  },
  summary: "Streaming Markdown & token reveal with blur-in motion and agent actions.",
  seo: {
    title: "Streaming Text",
    description:
      "Accessible React Streaming Text component built on @ui-sdk/core with word or character pacing, Speed fader scaling, reduced-motion fallback, and agent actions.",
  },
  about: {
    overview:
      "Reveals AI responses token by token with a monochrome trailing cursor and optional pause, resume, skip, and replay controls. Honors the global Speed fader and snaps to the full response immediately under prefers-reduced-motion.",
    useWhen: [
      "Animating simulated or buffered LLM responses with accessible pause, skip, and replay controls.",
      "Allowing automated tests and AI agents to pause, resume, complete, or restart a stream via createAgent().",
    ],
    accessibility:
      "Announces lifecycle state through a polite ARIA live region without spamming per-token updates, hides the decorative cursor from assistive tech, and reveals full text immediately when prefers-reduced-motion is enabled.",
    faq: [
      {
        question: "Does StreamingText work when text arrives incrementally from a real stream?",
        answer:
          "Yes. As the text prop grows, StreamingText preserves already-revealed tokens and smoothly streams the appended tail.",
      },
      {
        question: "How can tests or agents jump straight to the final output?",
        answer:
          "Call agent.act({ steps: [{ ref, action: \"complete\" }] }) or pass instant={true}.",
      },
    ],
  },
  picker: [
    {
      ask: "AI streaming text, token reveal, LLM response typewriter with pause and skip",
      install: ["streaming-text"],
      avoid: "Avoid unguarded setInterval typewriter effects that ignore prefers-reduced-motion.",
    },
  ],
  dates: { publishedAt: "2026-12-12", updatedAt: "2026-12-16" },
});
