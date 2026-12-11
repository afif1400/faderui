import { defineCatalogItem } from "@/lib/catalog/types";

export const tokenInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "token-input",
    name: "Token Input",
    description:
      "Rich text input built on UI SDK mixing editable text with atomic token chips, undo history, clipboard codecs, and TriggerMenu integration.",
    file: "components/ui/token-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "token input",
      "prompt input",
      "mention input",
      "inline chips",
      "rich composer",
    ],
  },
  summary:
    "Rich text field mixing editable copy with atomic chips for files and mentions.",
  seo: {
    title: "Token Input",
    description:
      "Accessible React TokenInput built on @ui-sdk/react with inline chips, undo history, clipboard codecs, TriggerMenu pairing, and agent operability.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/token-input for AI prompt composers and collaborative editors. Tokens move, copy, undo, and delete as atomic units, support pending and unresolved states, and serialize cleanly through codecs for forms and clipboard round-trips.",
    useWhen: [
      "AI prompt inputs combining text with attached files, skills, or context references.",
      "Message composers with inline @mentions or structured references.",
    ],
    accessibility:
      "Exposes a multiline textbox role with Field labeling, announces each token's label and kind, supports single-press caret navigation across chips, and keeps remove buttons hidden from keyboard focus since Backspace removes tokens.",
    faq: [
      {
        question: "How do I open suggestions when typing @ or / inside TokenInput?",
        answer:
          "Render a TriggerMenu directly inside TokenInput without TriggerMenuInput; it automatically binds to the TokenInput editor context.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
