import { defineCatalogItem } from "@/lib/catalog/types";

export const emptyStateMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "empty-state",
    name: "Empty State",
    description:
      "What a list or page shows before it has anything in it: an icon or picture, a title, a line of help and one or two actions, arriving in order. Agents can read it and press its actions by name.",
    file: "components/ui/empty-state.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["empty state", "blank slate", "no results", "no data", "zero state", "onboarding"],
  },
  summary: "An icon among faders pulled to zero, a title and actions that arrive in order.",
  seo: {
    title: "Empty State",
    description:
      "Animated React Empty State with an icon among faders pulled to zero or your own picture, a title, a description, one or two actions, and agent actions.",
  },
  about: {
    overview:
      "The icon is the cap of the middle fader on a small mixing desk. It lands in its channel, the faders beside it slide down to zero, because nothing is playing yet, and the title, description and actions rise after it. Under a pointer the faders come up a little, as if a hand were on the desk. The whole arrival is over in about half a second, so it never holds anyone up. An agent gets one entry with the words on the page and the names of the actions, and it presses the same buttons a person does.",
    useWhen: [
      "A list, table or inbox before its first item.",
      "A search or filter that found nothing, with a way to clear it.",
      "A feature that needs one step, such as a connection, before it works.",
    ],
    accessibility:
      "The title is a heading, so it shows up in a screen reader's list of headings; set level to fit the page around it. The picture is decoration and is skipped. Actions are your own buttons and links, in normal tab order, and can be pressed while the arrival still plays. Reduced motion fades everything in without movement.",
    faq: [
      {
        question: "Can I use my own illustration?",
        answer: "Yes. Put it in EmptyStateMedia with tile set to false, and it arrives without the tile and the faders.",
      },
      {
        question: "Which actions can an agent press?",
        answer:
          "Every button or link inside EmptyStateActions, by the name it shows. A disabled action, or one that is still running, is refused with the reason.",
      },
      {
        question: "Can I skip the arrival on the first load?",
        answer: "Set arrive to false and everything is in place from the start.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "what a list or search shows when it has nothing, empty state",
      install: ["empty-state"],
      avoid: "Avoid `alert` for an empty list; it is for a problem on a page that has content.",
    },
  ],
});
