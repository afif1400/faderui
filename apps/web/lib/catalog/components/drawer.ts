import { defineCatalogItem } from "@/lib/catalog/types";

export const drawerMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "drawer",
    name: "Drawer",
    description:
      "Animated edge sheet built on UI SDK with bottom, right, left, and top sides, spring drag-to-dismiss, snap points, and keyboard handle.",
    file: "components/ui/drawer.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["drawer", "bottom sheet", "slide over", "snap points", "ui sdk drawer"],
  },
  summary: "Edge sheet with drag-to-dismiss, snap points, and four sides.",
  seo: {
    title: "Drawer",
    description:
      "Animated React Drawer built on @ui-sdk/react with four-edge placement, spring drag physics, snap points, keyboard resize handle, and reduced-motion fade.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/drawer with Fader UI tokens and tuned sheet spring physics. Supports bottom, right, left, and top sides, snap points, nested stack scaling, and instant Escape dismissal.",
    useWhen: [
      "Contextual detail panels, filter sheets, or mobile-friendly forms that slide in from a viewport edge.",
      "Multi-height sheets where users drag or step through snap points with a keyboard-accessible handle.",
    ],
    accessibility:
      "Follows the WAI-ARIA dialog pattern while modal, traps focus, restores focus on close, provides a keyboard-operable DrawerHandle for snap points, and fades without sliding under reduced motion.",
    faq: [
      {
        question: "Which edges can the drawer open from?",
        answer:
          "Set side to bottom, right, left, or top (plus logical start and end for RTL layouts). The sheet, rounded corners, and overscroll skirt adapt automatically.",
      },
      {
        question: "How do keyboard users resize snap points?",
        answer:
          "Include DrawerHandle inside DrawerContent. Pressing it cycles snap points, arrow keys step along the drawer axis, and Home or End jump to the smallest or largest point.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A slide-over sheet or draggable bottom drawer",
      install: ["drawer"],
      avoid: "Use `dialog` for centered modal forms.",
    },
  ],
});
