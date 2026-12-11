import { defineCatalogItem } from "@/lib/catalog/types";

export const selectMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "select",
    name: "Select",
    description: "Animated popup select built on UI SDK with staggered option arrival, groups, separators, keyboard typeahead, and form submission.",
    file: "components/ui/select.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["dropdown select", "listbox", "form select", "ui sdk select"],
  },
  summary: "Popup select with staggered option motion, groups, and typeahead.",
  seo: {
    title: "Select",
    description: "Animated, agent-operable React Select built on @ui-sdk/react with staggered row entrance, keyboard typeahead, and form support.",
  },
  about: {
    overview: "Built on @ui-sdk/react/select with Fader UI's popup spring and row stagger. Supports structured ListData, groups, separators, disabled options, and optional mechanical tick feedback.",
    useWhen: [
      "Choosing one or several options from a compact list inside forms, filters, or toolbars.",
      "Dropdown pickers that need reliable typeahead, keyboard navigation, and form value submission.",
    ],
    accessibility: "Implements combobox and listbox ARIA semantics, Home/End/Arrow navigation, typeahead selection, instant keyboard open/close, and reduced-motion fade transitions.",
    faq: [
      {
        question: "Why pass items on Select when rendering SelectItem children?",
        answer: "Passing items to Select ensures labels resolve before the popup opens, including during server rendering.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A dropdown select menu to pick from options",
      install: ["select"],
      avoid: "Use `tabs` for switching between visible views in place.",
    },
  ],
});
