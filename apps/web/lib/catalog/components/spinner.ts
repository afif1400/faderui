import { defineCatalogItem } from "@/lib/catalog/types";

export const spinnerMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "spinner",
    name: "Spinner",
    description:
      "Loading indicator drawn as three small faders that ride up and down in turn, in three sizes, with an accessible label, a gentle pulse in place of movement under reduced motion, and a pending state agents can read.",
    file: "components/ui/spinner.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["loading spinner", "loading indicator", "loader", "pending state", "busy indicator"],
  },
  summary: "Quiet loading indicator drawn as three faders riding up and down in turn.",
  seo: {
    title: "Spinner",
    description:
      "Animated React Spinner in three sizes: three small faders move in turn on transform alone, with an accessible label, a soft reduced-motion pulse, and agent state.",
  },
  about: {
    overview:
      "Spinner says that something is pending and what it is. In place of a rotating ring it draws three tiny faders. Each cap travels, rests, and travels back a moment after its neighbour. It takes the colour of the text around it, so it sits in a button, a table cell, or an empty page without extra styling, and its CSS animation keeps running while the page is busy.",
    useWhen: [
      "Short waits with no known length, such as a save, a search, or an export that just started.",
      "Inside a button or a row, where a skeleton or a progress bar would be too large.",
    ],
    accessibility:
      "Renders a status with the label as its text; the glyph is hidden from screen readers. Set showLabel to show the text beside the glyph. Under reduced motion nothing moves: the caps stand level and light up softly one after another, so it still shows that something is loading.",
    faq: [
      {
        question: "When should I use Progress or Skeleton instead?",
        answer:
          "Use Progress when you know how far the work is, and Skeleton when you know the layout of what is coming. Spinner is for short waits where you know neither.",
      },
      {
        question: "How does an agent know the work is finished?",
        answer:
          "While the spinner is mounted, the agent snapshot lists it with its label and pending: true. Remove the spinner when the work is done and the entry leaves the page with it.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a small loading indicator for work with no known length",
      install: ["spinner"],
      avoid: "Avoid `spinner` when you know how far along the work is; use `progress`.",
    },
  ],
});
