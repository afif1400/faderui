import { defineCatalogItem } from "@/lib/catalog/types";

export const citationsMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "citations",
    name: "Citations",
    description:
      "Numbered inline marks and the list of sources an answer cites. A mark opens a small card with the title, site, a short quote and a link on hover, focus and tap.",
    file: "components/ui/citations.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["citations", "sources", "footnotes", "ai answer sources", "source card"],
  },
  summary: "Numbered marks, a source card on hover, focus and tap, and a source list.",
  seo: {
    title: "Citations",
    description:
      "React citations for AI answers: numbered inline marks, a source card on hover, focus and tap, linked highlighting, and sources agents can list and open.",
  },
  about: {
    overview:
      "Citations wraps an answer and puts a small numbered mark where each source is used. Resting on a mark, tabbing to it or tapping it opens one shared card with the source's site, title, a short quote and a link. Pointing at a mark lights its row in the source list, and pointing at a row lights every mark that cites it, with one soft highlight that slides between rows.",
    useWhen: [
      "Under or inside an assistant reply that relies on outside sources.",
      "In search answers and research summaries where people check claims.",
    ],
    accessibility:
      "Each mark is a button named with its number and title, and its card is a labelled dialog built on the Popover primitive. Focusing a mark with the keyboard opens the card without moving focus, Tab reaches the card's link, and Escape closes it. Source rows are links that say they open a new tab.",
    faq: [
      {
        question: "Can a source have no link?",
        answer:
          "Yes. Leave out url and its title shows as plain text in the card and the list. Without a site, the url's host is shown.",
      },
      {
        question: "What can an agent do?",
        answer:
          "It lists the sources and reads which card is open. It opens a card by id, number or title, and closes it. A source no mark cites opens beside its row; an unknown one is refused with the list of sources.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "sources, footnotes or numbered references in an AI answer",
      install: ["citations"],
      avoid: "Avoid plain `hover-card` for sources; it has no numbers and no source list.",
    },
  ],
});
