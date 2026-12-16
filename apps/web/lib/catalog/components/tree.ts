import { defineCatalogItem } from "@/lib/catalog/types";

export const treeMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "tree",
    name: "Tree",
    description:
      "Hierarchical tree view built on UI SDK with animated branch expansion, chevrons, single or multiple selection, checkboxes, and typeahead.",
    file: "components/ui/tree.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["tree", "tree view", "file explorer", "hierarchy", "ui sdk tree"],
  },
  summary: "Hierarchical tree view with animated branches, typeahead, and selection.",
  seo: {
    title: "Tree",
    description:
      "Animated React Tree view built on @ui-sdk/react with expandable chevrons, single and multiple selection, checkboxes, typeahead, and opt-in audio.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/tree with depth-aware indentation via --tree-level, smooth height transitions on TreeGroup, animated expand chevrons, tri-state checkboxes, and optional tick audio.",
    useWhen: [
      "File explorers, workspace outlines, and nested documentation sidebars with expandable folders.",
      "Hierarchical permission or category pickers needing cascading tri-state checkboxes or lazy branch loading.",
    ],
    accessibility:
      "Implements the WAI-ARIA tree view pattern with a single roving tab stop, Up/Down/Left/Right branch traversal, Home/End, wildcard sibling expansion, typeahead search, and localized status announcements.",
    faq: [
      {
        question: "Can Tree build its hierarchy directly from file path strings?",
        answer:
          "Yes. Pass a list of paths like ['src/index.ts', 'README.md'] to the paths prop, and folders are sorted before files. Rows built this way have no Fader UI styling. For styled rows, call treeFromPaths(paths) and render a TreeItem with TreeItemLabel and TreeItemIndicator for each entry.",
      },
      {
        question: "How do I enable cascading checkboxes on branches and leaves?",
        answer:
          "Set checkable on Tree, render TreeItemCheckbox inside TreeItemLabel, and optionally choose checkStrategy ('leaf', 'trunk', 'branch', or 'independent').",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "A hierarchical file or outline tree with expand/collapse and selection",
      install: ["tree"],
      avoid: "Use `listbox` for flat lists and `menu` for transient action popups.",
    },
  ],
});
