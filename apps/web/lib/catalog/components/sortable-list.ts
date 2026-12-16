import { defineCatalogItem } from "@/lib/catalog/types";

export const sortableListMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "sortable-list",
    name: "Sortable List",
    description:
      "Pointer- and keyboard-reorderable list with Motion layout spring transitions, live screen-reader announcements, opt-in pick-up/drop sounds, and UI SDK agent actions.",
    file: "components/ui/sortable-list.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: [
      "sortable list",
      "drag and drop list",
      "reorderable list",
      "keyboard reorder",
      "spring list",
    ],
  },
  summary: "Pointer and keyboard reorderable list with springs and pick-up/drop audio.",
  seo: {
    title: "Sortable List",
    description:
      "Animated React Sortable List built on @ui-sdk/core and Motion with pointer drag, keyboard grab-and-move, opt-in pick-up and drop sounds, and agent actions.",
  },
  about: {
    overview:
      "Lets visitors reorder items smoothly by pointer dragging the handle, grabbing with Space/Enter and moving with arrow keys, or tapping the built-in up/down step controls, backed by a UI SDK primitive for programmatic reordering.",
    useWhen: [
      "Ordering pipeline stages, playlist tracks, pinned navigation links, or prioritized tasks.",
      "Exposing programmatic reorder, moveUp, moveDown, moveToStart, and moveToEnd actions through createAgent().",
    ],
    accessibility:
      "Supports keyboard grab/move/drop/cancel (Space or Enter, ArrowUp/ArrowDown/Home/End, Escape) plus one-tap Move Up and Move Down controls, announces pickups, drops, and each move made with the keyboard or the step buttons via an assertive live region, and respects prefers-reduced-motion.",
    faq: [
      {
        question: "How does keyboard reordering work?",
        answer:
          "Focus any item's drag handle, press Space or Enter to pick it up, use ArrowUp, ArrowDown, Home, or End to move it, then press Space or Enter to drop or Escape to restore its starting order.",
      },
      {
        question: "Can I render custom row layouts?",
        answer:
          "Yes. Pass a renderItem function returning any React node, and optionally pass getItemLabel so drag handles and screen-reader announcements stay descriptive.",
      },
    ],
  },
  picker: [
    {
      ask: "sortable list, drag-and-drop list, reorderable rows with keyboard support",
      install: ["sortable-list"],
      avoid: "Avoid plain `listbox` when users need to reorder items rather than pick a value.",
    },
  ],
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-16" },
});
