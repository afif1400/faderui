import { defineCatalogItem } from "@/lib/catalog/types";

export const tooltipMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "tooltip",
    name: "Tooltip",
    description:
      "Animated hint tooltip built on UI SDK with shared handoff across triggers, TooltipProvider defaults, keyboard shortcut badges, and arrow.",
    file: "components/ui/tooltip.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["tooltip", "hint", "keyboard shortcut tooltip", "ui sdk tooltip"],
  },
  summary: "Hint tooltip with spring entrance, shared handoff, and shortcuts.",
  seo: {
    title: "Tooltip",
    description:
      "Animated React Tooltip built on @ui-sdk/react with automatic trigger grouping, TooltipProvider timing defaults, shortcut badges, and reduced-motion fade.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/tooltip with Fader UI's tooltip motion tokens and optional TooltipProvider defaults. Tooltips group automatically so moving along a toolbar hands off cleanly without waiting on delay.",
    useWhen: [
      "Naming icon-only toolbar buttons or adding a short plain-text hint and keyboard shortcut.",
      "Sharing one tooltip across many buttons via createTooltipController so it glides between targets.",
    ],
    accessibility:
      "Uses role='tooltip', keeps content in the accessibility tree to name or describe its trigger before focus arrives, opens on hover and keyboard focus, closes on Escape, and honors reduced motion.",
    faq: [
      {
        question: "Do I need TooltipProvider for grouped handoff?",
        answer:
          "No. @ui-sdk/react/tooltip coordinates group handoff automatically. TooltipProvider is optional when you want shared delay or closeDelay defaults across a subtree.",
      },
      {
        question: "How do I show a tooltip on touch devices for an info icon?",
        answer:
          "Pass toggleable to Tooltip so pressing the trigger toggles the hint on touch, mouse, and keyboard and announces it to screen readers.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A brief hover or focus hint with an optional shortcut",
      install: ["tooltip"],
      avoid: "Use `popover` for interactive controls inside a popup.",
    },
  ],
});
