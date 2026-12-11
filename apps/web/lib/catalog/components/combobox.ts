import { defineCatalogItem } from "@/lib/catalog/types";

export const comboboxMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "combobox",
    name: "Combobox",
    description:
      "Searchable single and multi-select combobox with removable chips, gliding highlight, popup motion, empty states, and opt-in sound.",
    file: "components/ui/combobox.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["combobox", "searchable select", "multi-select chips", "ui sdk combobox"],
  },
  summary: "Searchable single and multi-select combobox with chips and popup motion.",
  seo: {
    title: "Combobox",
    description:
      "Animated React Combobox built on @ui-sdk/react with single and multi-select chips, gliding row highlight, empty states, and localized labels.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/combobox with Fader UI popup spring motion, pointer-gliding highlights, removable chips for multiple mode, and localized controls. Typing filters options while closing restores the chosen label.",
    useWhen: [
      "Choosing one or several values from a long searchable list such as frameworks, countries, assignees, or tags.",
      "Multi-select tag inputs that need keyboard chip navigation, Backspace removal, and form value submission.",
    ],
    accessibility:
      "Follows the WAI-ARIA combobox list-autocomplete pattern with aria-activedescendant, keyboard chip navigation, localized chip removal labels via useMessages, instant keyboard dismissal, and reduced-motion opacity fades.",
    faq: [
      {
        question: "How do I enable multi-select with removable chips?",
        answer:
          "Pass multiple on Combobox and place ComboboxValue and ComboboxInput inside ComboboxChips, rendering each selected item as a ComboboxChip with ComboboxChipRemove.",
      },
      {
        question: "Why pass itemToLabel when using defaultValue?",
        answer:
          "Supplying itemToLabel lets Combobox resolve chip and input labels immediately on first render before the popup list mounts.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A searchable single- or multi-select dropdown with chips",
      install: ["combobox"],
      avoid: "Use `select` for short fixed option lists without typing and `autocomplete` for freeform text.",
    },
  ],
});
