import { defineCatalogItem } from "@/lib/catalog/types";

export const promptSuggestionsMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "prompt-suggestions",
    name: "Prompt Suggestions",
    description:
      "Starter and follow-up prompts as pills that wrap, or sit in one row that scrolls with faded edges. The arrow keys move between them, and a chosen pill lifts away.",
    file: "components/ui/prompt-suggestions.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["prompt suggestions", "suggested prompts", "starter prompts", "follow-up questions", "chat chips"],
  },
  summary: "Starter and follow-up prompts as pills that wrap or scroll in one row.",
  seo: {
    title: "Prompt Suggestions",
    description:
      "React suggested prompts for AI chat: pills that wrap or scroll with edge fades, arrow-key movement, a chosen pill that lifts away, and picks agents can make.",
  },
  about: {
    overview:
      "Prompt Suggestions offers ready prompts as round pills. Wrapped, they suit an empty chat; in one sideways row they suit the follow-ups under a reply, and the row fades only on the edge that has more to scroll to. A pill can carry a short label and a longer prompt. When one is chosen it fills, lifts and blurs away while the others close the gap; a new set of suggestions brings every pill back.",
    useWhen: [
      "In an empty chat, to show what the assistant can do.",
      "Under a reply, to offer the next questions without typing.",
    ],
    accessibility:
      "The pills are one toolbar with a single tab stop. The arrow keys move between them, with Up and Down also moving in the wrapped layout, and Home and End jump to the ends. When the focused pill is chosen, focus moves to its neighbour instead of being lost. The choice is announced politely, and the leaving pill is hidden from assistive tech at once.",
    faq: [
      {
        question: "Can my app refuse a suggestion?",
        answer:
          "Return false from onSelect. The pill stays, the live region says the suggestion could not be used, and an agent's step fails with the reason.",
      },
      {
        question: "What can an agent do?",
        answer:
          "It reads the suggestions still on offer and the one chosen last, and picks one by id or label. Unknown labels are refused with the list of suggestions, and a disabled row refuses every pick.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "starter prompts or follow-up questions as chips in an AI chat",
      install: ["prompt-suggestions"],
      avoid: "Avoid `segmented-control` for prompts; it picks one lasting option.",
    },
  ],
});
