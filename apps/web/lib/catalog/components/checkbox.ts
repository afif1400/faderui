import { defineCatalogItem } from "@/lib/catalog/types";

export const checkboxMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "checkbox",
    name: "Checkbox",
    description:
      "Animated checkbox and checkbox group built on UI SDK with checked, unchecked, and indeterminate states plus optional snap audio.",
    file: "components/ui/checkbox.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["checkbox", "checkbox group", "indeterminate checkbox", "parent checkbox", "ui sdk checkbox"],
  },
  summary: "Animated checkbox and group with indeterminate state and snap audio.",
  seo: {
    title: "Checkbox",
    description:
      "Animated React Checkbox and CheckboxGroup built on @ui-sdk/react with indeterminate support, form integration, and optional snap audio.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/checkbox with press-spring tactile feedback and animated check or indeterminate dash indicators. Includes CheckboxGroup with parent select-all synchronization and native form submission.",
    useWhen: [
      "Opt-in settings, consent confirmations, or multi-choice filter groups submitted in a form.",
      "Bulk table or list selections where a parent checkbox reflects checked, unchecked, and mixed child states.",
    ],
    accessibility:
      "Follows the WAI-ARIA checkbox and mixed-checkbox patterns with role='checkbox', aria-checked ('true', 'false', or 'mixed'), Space toggling, native form participation, and reduced-motion safety.",
    faq: [
      {
        question: "How do I build a Select All parent checkbox?",
        answer:
          "Wrap child checkboxes in CheckboxGroup, pass allValues for server-safe initial state, and render a Checkbox with the parent prop.",
      },
      {
        question: "Does Checkbox render a check icon automatically?",
        answer:
          "Yes. When no children are passed, Checkbox renders CheckboxIndicator with Check and Minus icons for checked and indeterminate states.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
