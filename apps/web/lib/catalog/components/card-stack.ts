import { defineCatalogItem } from "@/lib/catalog/types";

export const cardStackMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "card-stack",
    name: "Card Stack",
    description:
      "Pile of cards to go through one at a time by swipe, buttons or arrow keys, with the next cards showing behind, throws that leave at the finger's speed, optional Keep and Skip meanings, undo, an end state, and agent actions.",
    file: "components/ui/card-stack.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["card stack", "swipe cards", "swipe deck", "tinder cards", "card swiper"],
  },
  summary: "Pile of cards to swipe through, with Keep and Skip meanings, undo, and an end.",
  seo: {
    title: "Card Stack",
    description:
      "Animated React card stack: swipe, buttons or keys, cards that leave at the finger's speed, Keep and Skip meanings, undo, an end state, and agent actions.",
  },
  about: {
    overview:
      "Card Stack shows one card on top of a pile, with the next ones stepping back behind it. Drag the top card and it tilts with the drag while the meaning of that side rises on it; let go past a third of its width, or flick it, and it leaves at the speed it was let go. Give the two sides meanings, such as Skip and Keep, and the stack records each choice; undo brings the last card back from the side it left. It is a deck to decide through, not a slideshow: use Carousel to browse slides and Notification Stack for a tray of notices.",
    useWhen: [
      "Shortlisting: homes, candidates, designs or products, one at a time.",
      "Flashcard review and short onboarding decks a person works through once.",
    ],
    accessibility:
      "The stack is a focusable group named by its label and described as a card stack, with a description of its keys. Right Arrow goes on or takes the right-hand choice, Left Arrow goes back or takes the left-hand choice, and Backspace undoes. Every move has a button too. Only the top card is reachable; the ones behind and the ones gone are inert. Each move is announced, with the choice and the new card's place. Under reduced motion cards fade instead of flying.",
    faq: [
      {
        question: "How does a throw follow the finger?",
        answer:
          "The card's speed at release sets how long its exit takes, so a quick flick leaves quickly and a slow push glides off. A throw by key, button or agent uses a steady speed.",
      },
      {
        question: "What does an agent read and do?",
        answer:
          "The stack's own entry holds the index, the total, the top card's label, the two choices and the choices made so far. It can call next, back, or decide with a choice such as Keep. When the app holds the index and keeps it, the step fails and says so.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a stack of cards to swipe through and decide on one at a time",
      install: ["card-stack"],
      avoid: "Use `carousel` to browse slides and `notification-stack` for notices.",
    },
  ],
});
