import { defineCatalogItem } from "@/lib/catalog/types";

export const commandMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "command",
    name: "Command",
    description:
      "Fast filterable command palette built on UI SDK with fuzzy matching, match highlighting, sub-pages, shortcuts, and Dialog composition.",
    file: "components/ui/command.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "command",
      "command palette",
      "cmdk",
      "search menu",
      "ui sdk command",
    ],
  },
  summary: "Filterable command palette with fuzzy matching, pages, and shortcuts.",
  seo: {
    title: "Command",
    description:
      "Animated React Command palette built on @ui-sdk/react with fuzzy filtering, highlighted matches, nested pages, keyboard shortcuts, and Dialog support.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/command with localized search, empty, and async status copy, match-highlighting text marks, keyboard shortcuts, and seamless Dialog modal composition.",
    useWhen: [
      "Global Cmd+K or Ctrl+K command palettes that jump to routes, toggle settings, or run workspace actions.",
      "Inline searchable action lists, multi-page pickers, or async server-backed search menus.",
    ],
    accessibility:
      "Follows the WAI-ARIA combobox with always-visible listbox pattern, keeping focus in the search input via aria-activedescendant, announcing empty and loading statuses politely, and supporting keyboard shortcuts.",
    faq: [
      {
        question: "How do I open Command inside a modal dialog?",
        answer:
          "Compose Command inside Dialog and DialogContent, attach shortcut='mod+k' to DialogTrigger, and close the dialog inside Command's onAction callback.",
      },
      {
        question: "Does Command support async results from an API?",
        answer:
          "Yes. Pass filter={false} and status='loading' | 'idle' | 'error' along with CommandStatus and onQueryChange to stream server-ranked results.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A searchable command palette or quick-jump launcher",
      install: ["command", "dialog"],
      avoid: "Use `combobox` for form option selection and `autocomplete` for freeform text suggestions.",
    },
  ],
});
