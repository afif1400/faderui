import { defineCatalogItem } from "@/lib/catalog/types";

export const toolbarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "toolbar",
    name: "Toolbar",
    description:
      "Horizontal or vertical roving-focus toolbar built on UI SDK composing buttons, toggle groups, menus, inputs, links, and separators.",
    file: "components/ui/toolbar.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "toolbar",
      "action bar",
      "formatting toolbar",
      "roving focus",
      "ui sdk toolbar",
    ],
  },
  summary: "Roving-focus action bar uniting buttons, toggles, inputs, and links.",
  seo: {
    title: "Toolbar",
    description:
      "Animated React Toolbar built on @ui-sdk/react with one-tab-stop roving focus, vertical orientation, toggle groups, links, and inline inputs.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/toolbar with press-spring buttons, perpendicular separators, inline inputs, and links. Composes cleanly with Fader UI's Toggle, ToggleGroup, Menu, and Select parts.",
    useWhen: [
      "Rich-text formatting bars, canvas tool palettes, and table action headers with clustered commands.",
      "Vertical side toolbars where Up and Down arrows traverse tools without adding dozens of tab stops.",
    ],
    accessibility:
      "Follows the WAI-ARIA toolbar pattern with role='toolbar', aria-orientation, a single roving tab stop remembering the last focused item, discoverable aria-disabled items, and caret-aware input navigation.",
    faq: [
      {
        question: "How do ToggleGroup and MenuTrigger join the Toolbar's arrow-key focus?",
        answer:
          "Toggle and ToggleGroup join automatically when placed inside Toolbar. For MenuTrigger or SelectTrigger, render them through ToolbarButton via render={<MenuTrigger />}.",
      },
      {
        question: "Can a Toolbar run vertically like a drawing palette?",
        answer:
          "Yes. Pass orientation='vertical' on Toolbar; arrow keys switch to Up/Down and ToolbarSeparator rotates automatically.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
