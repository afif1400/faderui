import { defineCatalogItem } from "@/lib/catalog/types";

export const resizableMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "resizable",
    name: "Resizable",
    description:
      "Horizontal and vertical split pane layout built on UI SDK with draggable and keyboard-steppable resize handles, focus rings, and localized labels.",
    file: "components/ui/resizable.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["resizable", "split pane", "resizable panels", "window splitter", "ui sdk resizable"],
  },
  summary: "Interactive split pane layout with draggable and keyboard-steppable handles.",
  seo: {
    title: "Resizable",
    description:
      "Accessible React Resizable split panes built on @ui-sdk/react with pointer drag, keyboard stepping, collapsible panels, and localized handles.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/resizable for horizontal, vertical, and nested split layouts. Provides thin dividers with generous pointer and touch hit areas, optional tactile grip badges, collapsible panes, and localized default handle labels via useMessages.",
    useWhen: [
      "Building IDE-style sidebars, split editors, mail clients, or inspector panels users size to taste.",
      "Persisting user-chosen pane widths across reloads via autoSaveId and storage.",
    ],
    accessibility:
      "Implements the WAI-ARIA window splitter pattern with focusable separator handles, aria-valuenow/min/max bounds, arrow-key and Shift+arrow stepping, Home/End extremes, Enter collapse/restore, and localized fallback aria-labels.",
    faq: [
      {
        question: "How do I show a visible grip pill on a resize handle?",
        answer: "Pass withHandle on ResizableHandle to render a centered grip icon that highlights during hover and drag.",
      },
      {
        question: "Can I nest a vertical Resizable inside a horizontal panel?",
        answer: "Yes. Nested Resizable groups automatically omit the outer card border so inner dividers align flush inside their parent panel.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
