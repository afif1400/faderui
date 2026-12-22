import { defineCatalogItem } from "@/lib/catalog/types";

export const messageBranchesMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "message-branches",
    name: "Message Branches",
    description:
      "Pager for the versions of one chat message after a regenerate or an edit: previous, next and 2 of 3, with each version sliding in from its side and the height following.",
    file: "components/ui/message-branches.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["message branches", "response versions", "regenerate versions", "chat branch pager", "edit history"],
  },
  summary: "Pager for the versions of one chat message, with a direction-aware swap.",
  seo: {
    title: "Message Branches",
    description:
      "React Message Branches for AI chat: step through regenerated or edited versions with arrows and keys, a direction-aware slide, and an agent-readable count.",
  },
  about: {
    overview:
      "Message Branches holds the versions of one message and shows one at a time. Previous and next, or the arrow keys, slide the next version in from the side it comes from while the frame glides to its height, and the numbers in 2 of 3 roll. A version that arrives while the person reads an older one does not move them: a small mark on the next button says it is there. Set followLatest, or control the value, when the app should take them to it. With one version no pager is shown.",
    useWhen: [
      "An assistant reply that can be regenerated, keeping the earlier answers.",
      "A person's message that can be edited and sent again, keeping each text.",
    ],
    accessibility:
      "The pager is a group named by its position, such as Version 2 of 3. Left and Right Arrow step, Home and End go to the first and the last, and the buttons stay focusable at the ends with aria-disabled. Each move, and a new version waiting, is announced once. Under reduced motion versions fade without sliding.",
    faq: [
      {
        question: "Where does Regenerate go?",
        answer:
          "Pass MessageActions to actions. It sits on the same row after the pager, and its Copy can copy the version on screen.",
      },
      {
        question: "What does an agent read?",
        answer:
          "Its own entry with value, the version shown counting from 1, and count. It can call goTo, next and previous. With one version the agent is not shown it, since there is nowhere to go.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "previous and next through regenerated or edited versions of one chat message, 2 of 3",
      install: ["message-branches"],
      avoid: "Avoid `pagination` or `carousel` for versions of a reply; they do not mark a new one or keep the message's height smooth.",
    },
  ],
});
