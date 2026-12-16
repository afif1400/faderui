import { defineCatalogItem } from "@/lib/catalog/types";

export const expandableCardMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "expandable-card",
    name: "Expandable Card",
    description:
      "Card that grows in place over what follows it to show more detail, then shrinks back. Closes on Escape, returns focus, and an agent can read, open, and close it.",
    file: "components/ui/expandable-card.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["expanding card", "card details", "disclosure card", "show more card", "shared layout"],
  },
  summary: "Card that grows in place to show more detail, then shrinks back.",
  seo: {
    title: "Expandable Card",
    description:
      "Animated React card that expands in place with transform and opacity only, so the page never shifts. Escape to close, focus handled, and agents can open it.",
  },
  about: {
    overview:
      "Expandable Card shows a title, a short summary, and a picture or figure, then grows on a spring to reveal the rest. The bottom edge travels down while the detail stands still behind it, and each block settles in just after the one above. It grows over whatever follows, so nothing else on the page moves, and corners, borders, and text are never stretched.",
    useWhen: [
      "Lists of orders, trips, plans, or people where each row holds a little more than fits.",
      "Dashboards where opening one card must not push the others around.",
    ],
    accessibility:
      "The title sits in a heading and names a real button that reports whether the card is open. Enter and Space open and close it. Escape closes it, and focus goes back to the button if it was inside. By default the card also closes when focus moves past it, so it never covers the control that has focus. Under reduced motion the detail fades in at full size.",
    faq: [
      {
        question: "Does opening a card push the page down?",
        answer:
          "No. The detail grows over what follows, so the page keeps its place. Leave room below the last card, and avoid a parent that hides its overflow.",
      },
      {
        question: "How does an agent open it?",
        answer:
          "The card's entry is a collapsible named by its title, with open as its state. The setOpen action takes true or false, the same change a click makes.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a card that expands in place to show more detail",
      install: ["expandable-card"],
      avoid: "Avoid `accordion` for a single card; it is for a stacked list of sections.",
    },
  ],
});
