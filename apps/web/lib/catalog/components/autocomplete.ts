import { defineCatalogItem } from "@/lib/catalog/types";

export const autocompleteMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "autocomplete",
    name: "Autocomplete",
    description:
      "Freeform text input with filtered suggestion popup, gliding highlight, match marking, clear button, and opt-in sound.",
    file: "components/ui/autocomplete.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["autocomplete", "search suggestions", "typeahead input", "ui sdk autocomplete"],
  },
  summary: "Freeform text input with filtered suggestions and gliding highlight.",
  seo: {
    title: "Autocomplete",
    description:
      "Animated React Autocomplete built on @ui-sdk/react with filtered suggestions, gliding row highlight, clear control, and localized labels.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/autocomplete with Fader UI popup spring motion, a pointer-gliding active row highlight, and localized clear and toggle controls. Any typed text remains valid while suggestions accelerate entry.",
    useWhen: [
      "Search fields, jump-to bars, or freeform text inputs where suggestions help but custom text is allowed.",
      "Inputs that benefit from inline completion, keyword matching, and clear actions.",
    ],
    accessibility:
      "Implements the WAI-ARIA combobox list-autocomplete pattern with aria-activedescendant focus management, instant keyboard open/close, Escape dismissal, and reduced-motion opacity transitions.",
    faq: [
      {
        question: "When should I use Autocomplete instead of Combobox?",
        answer:
          "Use Autocomplete when the typed text itself is the value and users can submit custom strings. Use Combobox when the value must be chosen from a defined set of options.",
      },
      {
        question: "Does the row highlight lag during fast keyboard navigation?",
        answer:
          "No. The highlight glides on SPRING_LAYOUT when moving with a pointer and snaps immediately during keyboard arrowing or under prefers-reduced-motion.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A freeform text input with filtered autocomplete suggestions",
      install: ["autocomplete"],
      avoid: "Use `combobox` when values must come from a known option set.",
    },
  ],
});
