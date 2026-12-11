import { defineCatalogItem } from "@/lib/catalog/types";

export const inputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "input",
    name: "Input",
    description: "Accessible text input built on UI SDK with InputGroup prefix/suffix framing and an integrated Escape-aware clear button.",
    file: "components/ui/input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["text input", "input group", "clearable input", "form input"],
  },
  summary: "Text input with InputGroup framing and an Escape-aware clear trigger.",
  seo: {
    title: "Input",
    description: "Accessible React Input, InputGroup, and InputClear built on @ui-sdk/react with Field integration and agent operability.",
  },
  about: {
    overview: "Builds on @ui-sdk/react/input to provide crisp single-line text entry, grouped prefix/suffix framing, and an InputClear trigger that empties the value and restores focus.",
    useWhen: [
      "Single-line text, email, search, or URL inputs inside forms and dialogs.",
      "Inputs that benefit from inline prefixes, icons, or a one-click clear button.",
    ],
    accessibility: "Uses a native input element with Field wiring, aria-invalid error styling, localized InputClear labels via useMessages, and Escape-to-clear keyboard behavior.",
    faq: [
      {
        question: "How do I customize the clear button accessible label?",
        answer: "Pass labels={{ clear: 'Clear search' }} or an explicit aria-label prop to InputClear.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
