import { defineCatalogItem } from "@/lib/catalog/types";

export const listboxMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "listbox",
    name: "Listbox",
    description:
      "Always-visible single or multi-select listbox built on UI SDK with roving focus, typeahead, Shift range selection, groups, and form support.",
    file: "components/ui/listbox.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["listbox", "multi select list", "accessible list", "option list", "ui sdk listbox"],
  },
  summary: "Always-visible single or multi-select listbox with typeahead and ranges.",
  seo: {
    title: "Listbox",
    description:
      "Animated React Listbox built on @ui-sdk/react with single and multiple selection, Shift range selection, groups, and roving focus.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/listbox for persistent option lists. Supports single and multiple selection, automatic or manual activation, grouped sections, icons, virtual focus, and native form submission.",
    useWhen: [
      "Sidebars, filter panels, or preference pickers where options should stay continuously visible rather than hidden inside a popup.",
      "Multi-item lists that benefit from Shift range selection, Ctrl/Cmd+A select all, and keyboard typeahead.",
    ],
    accessibility:
      "Implements the WAI-ARIA listbox pattern with one roving tab stop (or aria-activedescendant via virtualFocus), typeahead search, Space/Enter activation, disabled option skipping, and reduced-motion safety.",
    faq: [
      {
        question: "How is Listbox different from Select?",
        answer:
          "Listbox keeps its options permanently visible in the page layout and supports Shift range selection and Ctrl/Cmd+A, whereas Select opens a compact popup menu on demand.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
