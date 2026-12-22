import { defineCatalogItem } from "@/lib/catalog/types";

export const messageActionsMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "message-actions",
    name: "Message Actions",
    description:
      "The row under a chat reply: copy, helpful and not helpful, regenerate, edit and actions of your own, as one keyboard stop with honest copy results and feedback agents can read and set.",
    file: "components/ui/message-actions.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["message actions", "chat feedback", "thumbs up down", "regenerate response", "copy reply"],
  },
  summary: "Copy, feedback, regenerate, edit and custom actions under a chat reply.",
  seo: {
    title: "Message Actions",
    description:
      "React action row for AI chat replies: copy that reports a refused clipboard, feedback that can be taken back, regenerate, edit, and actions agents can run.",
  },
  about: {
    overview:
      "Message Actions is the row of small round buttons under a reply. Helpful and not helpful are one choice: pressing the other moves a single highlight across, and pressing the chosen one again takes it back. Copy turns into a check, or into a cross when the browser refuses the clipboard. Regenerate spins while the app works, and actions of your own sit after the built-in ones. Only the actions the app handles are shown: no callback, no button.",
    useWhen: [
      "Under assistant replies, to collect feedback and offer copy and regenerate.",
      "Under a person's own message, to offer edit and copy.",
    ],
    accessibility:
      "The row is a toolbar with one tab stop; the arrow keys, Home and End move between its buttons. Each button is named, the two feedback buttons report pressed, and results such as Copied, Could not copy or Feedback was not saved are announced politely. Under reduced motion icons swap without moving.",
    faq: [
      {
        question: "What happens when my app does not save the feedback?",
        answer:
          "Cancel it in onFeedbackChange, or keep passing the old feedback. The buttons stay as they were, the live region says the feedback was not saved, and an agent's step fails.",
      },
      {
        question: "What can an agent do?",
        answer:
          "It reads the verdict, whether the reply was copied and every action the row offers. It can copy, set or clear feedback, regenerate, edit, and run any action by id or label. Missing actions are refused with the list of what the row offers.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "copy, thumbs up, regenerate and edit buttons under an AI reply",
      install: ["message-actions"],
      avoid: "Avoid `toolbar` here; it has no feedback or copy states. Use `copy-button` for a single copy action.",
    },
  ],
});
