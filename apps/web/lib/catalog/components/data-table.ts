import { defineCatalogItem } from "@/lib/catalog/types";

export const dataTableMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "data-table",
    name: "Data Table",
    description:
      "Sortable, filterable, row-selectable data table with a column visibility popover, roving row keyboard navigation, opt-in sound, and UI SDK agent actions.",
    file: "components/ui/data-table.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: [
      "data table",
      "sortable table",
      "filterable table",
      "selectable rows",
      "column visibility",
      "react table",
    ],
  },
  summary: "Sortable, filterable, selectable table with column toggles and agent actions.",
  seo: {
    title: "Data Table",
    description:
      "Animated React Data Table built on @ui-sdk/core with column sorting, search filtering, row selection, column toggles, keyboard focus, and agent actions.",
  },
  about: {
    overview:
      "Combines sorting by one column at a time, live search filtering, row selection checkboxes, and a Popover-backed column visibility menu on top of a UI SDK primitive so humans and AI agents can sort, filter, and select rows through the same contract.",
    useWhen: [
      "Presenting structured records such as deployments, users, orders, or logs where visitors need sorting, quick filtering, and row selection.",
      "Exposing programmatic sort, filter, selectRow, selectAll, clearSelection, and toggleColumn actions through createAgent().",
    ],
    accessibility:
      "Uses semantic table markup with aria-sort on column headers, localized accessible labels for search, selection checkboxes, and sort buttons via useMessages, roving Up/Down/Home/End keyboard focus across rows with Space selection, and a Popover column picker.",
    faq: [
      {
        question: "Can I control sorting, filtering, or row selection from outside?",
        answer:
          "Yes. Pass sort, filter, selectedRows, or hiddenColumns along with their change callbacks, or leave them uncontrolled with defaultSort, defaultFilter, defaultSelectedRows, and defaultHiddenColumns.",
      },
      {
        question: "How do agents operate the table?",
        answer:
          "The underlying primitive registers as data-table in createAgent() and exposes sort, filter, selectRow, selectAll, clearSelection, and toggleColumn actions with validation errors on unknown columns or rows.",
      },
    ],
  },
  picker: [
    {
      ask: "data table, sortable table, filterable table with row selection and column visibility",
      install: ["data-table"],
      avoid: "Avoid hand-rolling raw HTML `<table>` when you need sorting, filtering, selection, and agent actions.",
    },
  ],
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-16" },
});
