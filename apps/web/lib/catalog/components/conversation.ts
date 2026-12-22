import { defineCatalogItem } from "@/lib/catalog/types";

export const conversationMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "conversation",
    name: "Conversation",
    description:
      "The scrolling column of an AI chat. It follows a streaming reply, lets go the moment the person scrolls up, keeps their place when older messages load, and counts what arrived meanwhile.",
    file: "components/ui/conversation.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["chat conversation", "message list", "stick to bottom", "chat scroll", "jump to latest"],
  },
  summary: "A chat scroll area that follows streaming replies and counts unread ones.",
  seo: {
    title: "Conversation",
    description:
      "React chat scroll area: follows streaming replies, stops when you scroll up, keeps your place as history loads, and offers a jump to latest pill with a count.",
  },
  about: {
    overview:
      "Conversation holds the messages of a chat. While a reply streams it stays on the newest line; one flick upward and it lets go, so reading is never pulled away. Older messages loading above keep the message you were reading exactly where it was. While you are away from the end a Jump to latest pill rises, counting the replies that arrived below with a rolling number, and glides you back. Chat Messages inside it animate in only when they really arrive.",
    useWhen: [
      "As the message area of an assistant, support chat or agent console.",
      "Anywhere new entries stream in at the bottom while people may read further up.",
    ],
    accessibility:
      "The message area is a focusable log, so the keyboard can scroll it. It does not read streamed words one by one: it says who is writing, then reads the finished reply once, and marks itself busy while a reply streams. The jump pill is a button whose name includes the unread count.",
    faq: [
      {
        question: "How does it know the person scrolled up?",
        answer:
          "An upward wheel, a key such as Page Up, a finger on the list or a drag on the scrollbar lets go of the end. Content getting shorter does not. Coming back within the threshold of the bottom follows again, and so does sending a message.",
      },
      {
        question: "What can an agent do?",
        answer:
          "It reads the message count, whether the newest message is in view and how many arrived unseen. It can jump to the end; the step fails if the view did not get there.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a chat scroll area that sticks to the newest message and has a jump to latest button",
      install: ["conversation"],
      avoid: "Avoid plain `scroll-area` for a chat; it does not follow new messages.",
    },
  ],
});
