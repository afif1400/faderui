import { defineCatalogItem } from "@/lib/catalog/types";

export const copyButtonMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "copy-button",
    name: "Copy Button",
    description: "Animated clipboard copy micro-interaction with spring icon morph, screen-reader confirmation, optional chime, and UI SDK agent support.",
    file: "components/micro/copy-button.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["copy to clipboard", "clipboard button", "copy icon", "micro interaction"],
  },
  summary: "Clipboard button with spring icon swap and live-region confirmation.",
  seo: {
    title: "Copy Button",
    description: "Animated React CopyButton micro-interaction with spring Copy-to-Check morph, ARIA live confirmation, optional Web Audio chime, and agent action.",
  },
  about: {
    overview: "Built on a focused UI SDK custom primitive paired with Motion AnimatePresence so the copy icon morphs into a checkmark on activation, resets cleanly after resetMs, and announces completion politely.",
    useWhen: [
      "Code blocks, CLI install commands, API keys, and shareable links.",
      "Compact icon-only or labeled copy actions that benefit from crisp confirmation feedback.",
    ],
    accessibility: "Renders a native button with localized aria-label via useMessages, announces copied state through an aria-live polite region, strips scale and blur under reduced motion, and exposes the copy action to UI SDK agents.",
    faq: [
      {
        question: "How long does the checkmark stay visible?",
        answer: "By default 1600 ms. Pass resetMs to shorten or lengthen the confirmation window.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A copy-to-clipboard button with checkmark feedback",
      install: ["copy-button"],
      avoid: "Use `button` for general actions.",
    },
  ],
});
