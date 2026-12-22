import { defineCatalogItem } from "@/lib/catalog/types";

export const messageQueueMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "message-queue",
    name: "Message Queue",
    description:
      "Messages a person writes while the agent is still working, held above the prompt: edit, remove, drag or move with the keyboard, send now, pause, and a long queue that folds.",
    file: "components/ui/message-queue.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["message queue", "queued chat messages", "ai chat follow ups", "reorder queued prompts", "send now queue"],
  },
  summary: "Follow-up messages waiting above the prompt while the agent works.",
  seo: {
    title: "Message Queue",
    description:
      "React Message Queue for AI chat: hold follow-ups while the agent works, then edit, reorder by drag or keyboard, send now or pause. Agents read it in order.",
  },
  about: {
    overview:
      "Message Queue holds what a person types while the agent is still answering, in a short list just above the prompt. The next message to go is marked, and a slow light runs along its edge while the queue is live. Each message can be edited in place, removed, dragged by its grip or moved with the keyboard, and sent at once. When the app sends the next one, it rises out of the list toward the conversation and the gap closes behind it. A pause holds the queue, and past a few messages the rest fold under Show more.",
    useWhen: [
      "A chat lets people keep typing while a reply streams, and sends their messages in turn.",
      "People should be able to fix, reorder or drop a follow-up before the agent reads it.",
    ],
    accessibility:
      "The queue is a named group with a list inside. Each grip is a button: Space picks a message up, the arrows move it, Space drops it and Escape puts it back, and each step is read out. Move up and Move down buttons appear on keyboard focus for screen readers that turn Space into a click. Sent, removed and queued messages are announced politely, and focus stays in the queue when a row leaves.",
    faq: [
      {
        question: "Who sends the messages?",
        answer:
          "Your app. When the agent finishes, take the first message out of items and send it; the queue shows it leaving. If the person is editing that one, onEditingChange has told you its id: wait until they finish. Send now calls onSendNow, which can say no by returning false.",
      },
      {
        question: "Can an agent change the queue?",
        answer:
          "By default it only reads the messages in order and whether the queue is paused. Set allowAgent and it can also edit, remove, move, send now and pause, through the same callbacks a person uses.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "follow-up messages that wait while the AI is still answering, a prompt queue",
      install: ["message-queue"],
      avoid: "Avoid a bare `sortable-list`; it has no send now, pause or next message.",
    },
  ],
});
