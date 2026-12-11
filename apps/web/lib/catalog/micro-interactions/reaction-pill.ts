import { defineCatalogItem } from "@/lib/catalog/types";

export const reactionPillMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "reaction-pill",
    name: "Reaction Pill",
    description:
      "Compact toggleable emoji reaction chip with spring pop, rolling count transition, optional sound cues, and UI SDK agent actions.",
    file: "components/micro/reaction-pill.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["reaction pill", "emoji reaction", "reaction chip", "micro interaction"],
  },
  summary: "Toggleable emoji reaction chip with spring pop and rolling count.",
  seo: {
    title: "Reaction Pill",
    description:
      "Animated React ReactionPill micro-interaction with spring emoji pop, rolling tabular count, aria-pressed state, optional sound, and UI SDK agent actions.",
  },
  about: {
    overview:
      "Uses a UI SDK toggle primitive to drive controlled or uncontrolled emoji reaction state with a celebratory spring pop and rolling count transition.",
    useWhen: [
      "Comment threads, changelogs, issue trackers, and community feeds.",
      "Compact inline reaction rows where multiple independent emoji chips sit side by side.",
    ],
    accessibility:
      "Pairs aria-pressed with a localized accessible reaction label via useMessages, hides decorative emoji glyphs from duplicate reading, and exposes toggle and setReacted to UI SDK agents.",
    faq: [
      {
        question: "How does count behave when reacted is controlled?",
        answer:
          "When reacted is passed as a controlled prop, ReactionPill displays count directly so server or store updates never double-increment.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
