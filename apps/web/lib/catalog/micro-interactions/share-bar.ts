import { defineCatalogItem } from "@/lib/catalog/types";

export const shareBarMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "share-bar",
    name: "Share Bar",
    description:
      "Inline share trigger that morphs smoothly into quick copy and share actions with Escape dismissal, optional sound, and UI SDK agent actions.",
    file: "components/micro/share-bar.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["share bar", "copy link bar", "inline share", "micro interaction"],
  },
  summary: "Inline trigger that morphs into quick copy and share link actions.",
  seo: {
    title: "Share Bar",
    description:
      "Animated React ShareBar micro-interaction morphing from a compact share button into inline copy and link actions with Escape close and agent actions.",
  },
  about: {
    overview:
      "Combines a UI SDK custom primitive for open and copied state with transform-only AnimatePresence morphing so sharing stays inline without spawning a heavy modal.",
    useWhen: [
      "Article headers, documentation footers, and project cards that offer quick link copying.",
      "Compact toolbars where sharing actions should stay tucked away until requested.",
    ],
    accessibility:
      "Wires aria-expanded on the trigger, supports Escape to collapse, announces copied links via aria-live polite, and exposes open, close, and copyLink to UI SDK agents.",
    faq: [
      {
        question: "Can custom destination links be added to ShareBar?",
        answer:
          "Yes. Pass an actions array of id, label, and href items to render custom destinations beside the built-in copy link button.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
