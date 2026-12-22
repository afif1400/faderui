import { defineCatalogItem } from "@/lib/catalog/types";

export const chatMessageMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "chat-message",
    name: "Chat Message",
    description:
      "One turn in an AI chat from a person, an assistant or the system, with avatar, name, time, a body that holds any content, a delivery status with Retry, automatic grouping, and a calm arrival.",
    file: "components/ui/chat-message.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["chat message", "chat bubble", "ai chat turn", "message status", "assistant message"],
  },
  summary: "One chat turn with avatar, name, time, delivery status, Retry and grouping.",
  seo: {
    title: "Chat Message",
    description:
      "Animated React chat message for AI apps: person, assistant and system turns, sending and failed states with Retry, automatic grouping, and agent-readable state.",
  },
  about: {
    overview:
      "Chat Message is one turn of a conversation. A person's turn is a bubble on the right, an assistant's turn sits on the left beside its avatar with room for streamed text, tool calls and code, and a system turn is a quiet line across the thread. Its status ring spins while sending, closes into a check once sent, and turns into a mark with Retry when it fails. Turns from one author a few minutes apart group on their own.",
    useWhen: [
      "AI assistants, support chats and copilots that show a thread of turns.",
      "Any chat where a person must see that a message is still on its way, or that it did not go through.",
    ],
    accessibility:
      "Each turn is an article named by its author and time. Grouped turns keep their name and time for screen readers. The status is read in words, a failure is announced politely, and Retry is a real button. Under reduced motion turns fade in without moving.",
    faq: [
      {
        question: "How does grouping work?",
        answer:
          "A turn whose author and role match the turn just before it, within five minutes, hides its avatar and name. Pass continued to decide yourself.",
      },
      {
        question: "What does an agent read?",
        answer:
          "The turn's own entry holds its role, author, status, plain text and time. On a failed turn it can call retry, which runs onRetry and fails the step when the app reports that it did not go through.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a chat bubble or message row with avatar, name, time and delivery status",
      install: ["chat-message"],
      avoid: "Use `ai-prompt-input` for the box people type in and `streaming-text` for text that arrives bit by bit.",
    },
  ],
});
