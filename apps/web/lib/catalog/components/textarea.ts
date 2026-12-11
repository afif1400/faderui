import { defineCatalogItem } from "@/lib/catalog/types";

export const textareaMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "textarea",
    name: "Textarea",
    description:
      "Multi-line text field built on UI SDK with auto-resize, keyboard submit shortcuts, Field wiring, and agent operability.",
    file: "components/ui/textarea.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "textarea",
      "multiline input",
      "auto resize",
      "submit shortcut",
      "form input",
    ],
  },
  summary:
    "Multi-line text input with auto-resize, submit shortcuts, and Field wiring.",
  seo: {
    title: "Textarea",
    description:
      "Accessible React Textarea built on @ui-sdk/react with auto-resize, keyboard submit shortcuts, Field wiring, and agent operability.",
  },
  about: {
    overview:
      "Builds on @ui-sdk/react/textarea for multi-line messages, notes, and release summaries. Supports content-driven auto-resize, mod+enter or enter submit shortcuts, and imperative control through createInputController.",
    useWhen: [
      "Long-form notes, comments, descriptions, and chat composers.",
      "Fields that should grow with typed text up to a bounded height.",
    ],
    accessibility:
      "Renders a native textarea connected automatically to FieldLabel, FieldDescription, and FieldError, keeping native spellcheck, selection, IME composition guards, and keyboard behavior intact.",
    faq: [
      {
        question: "How do I submit a form with Command+Enter or Control+Enter?",
        answer:
          "Pass submitShortcut='mod+enter' to Textarea. Enter still inserts a newline, and IME composition is never interrupted.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
