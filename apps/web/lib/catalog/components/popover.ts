import { defineCatalogItem } from "@/lib/catalog/types";

export const popoverMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "popover",
    name: "Popover",
    description:
      "Animated floating panel built on UI SDK with collision-aware placement, directional arrow, popup spring motion, and instant Escape.",
    file: "components/ui/popover.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["popover", "floating panel", "anchored dialog", "ui sdk popover"],
  },
  summary: "Anchored floating panel with popup spring motion and arrow.",
  seo: {
    title: "Popover",
    description:
      "Animated React Popover built on @ui-sdk/react with collision-aware placement, directional arrow, spring entrance, blur clear, and instant keyboard dismissal.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/popover with Fader UI's popup spring and layer bridge. Anchors cleanly beside its trigger, flips away from viewport edges, and keeps keyboard interactions instant.",
    useWhen: [
      "Compact interactive panels such as share links, inline filters, or quick-edit forms tied to a specific button.",
      "Anchored controls that need keyboard focus management without blocking the entire page.",
    ],
    accessibility:
      "Assigns role='dialog', connects PopoverTitle and PopoverDescription via ARIA attributes, moves focus into the panel on open, closes on Escape or outside press, and restores focus to the trigger.",
    faq: [
      {
        question: "Can one popover serve multiple triggers in a list?",
        answer:
          "Yes. Create a controller with createPopoverController and pass it to the Popover and each PopoverTrigger with a row payload.",
      },
      {
        question: "Does Popover work inside other overlays?",
        answer:
          "Yes. useLayerBridge coordinates Escape and focus ownership with dialogs, drawers, and menus so only the topmost layer dismisses.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "An interactive floating panel anchored to a button",
      install: ["popover"],
      avoid: "Use `tooltip` for short non-interactive hints and `hover-card` for read-only hover previews.",
    },
  ],
});
