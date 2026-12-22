import { defineCatalogItem } from "@/lib/catalog/types";

export const flipCardMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "flip-card",
    name: "Flip Card",
    description:
      "Two-sided card that turns over on a spring around either axis, by a press or the keyboard, with an inert hidden side, focus that follows the turn, a steady height, and agent actions.",
    file: "components/ui/flip-card.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["flip card", "flashcard", "card flip", "3d card", "two sided card"],
  },
  summary: "Two-sided card that turns over by press or keyboard, on either axis.",
  seo: {
    title: "Flip Card",
    description:
      "Animated React flip card: turns on a spring around either axis by press or keyboard, keeps the hidden side inert, holds its height, and lets agents read and turn it.",
  },
  about: {
    overview:
      "Flip Card holds a front and a back in the same spot, so it is always as tall as its taller side and nothing below it moves when it turns. Each side has a turn button, and a press on the card's own surface turns it too, while links, buttons and fields on it keep working. Each turn keeps going the same way, light falls off a face as it stands on its edge, and the shadow underneath narrows with it.",
    useWhen: [
      "Flashcards and quizzes, with the answer on the back.",
      "A compact summary with details or actions on the reverse, such as a plan or a team member.",
    ],
    accessibility:
      "The card is a group named by its label, described as a flip card. The turn button on each side says what it does, Show back or Show front, and works with Enter and Space. The hidden side is inert, so it is out of the tab order and hidden from screen readers; when the side with focus turns away, focus moves to the turn button on the side that now shows, and the new side is announced. Under reduced motion the sides cross-fade in place.",
    faq: [
      {
        question: "Can the app refuse a turn?",
        answer:
          "Yes. Call details.cancel() in onSideChange, or hold side and leave it as it is. The card stays, no sound plays, and an agent's step fails with the side it still shows.",
      },
      {
        question: "What does an agent read and do?",
        answer:
          "The card's own entry holds its label, the side that shows and whether it is disabled. It can call setSide with front or back, or flip.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a card that flips to show its back, flashcards",
      install: ["flip-card"],
      avoid: "Use `expandable-card` to show more detail in place.",
    },
  ],
});
