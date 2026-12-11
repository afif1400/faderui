import { defineCatalogItem } from "@/lib/catalog/types";

export const toggleMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "toggle",
    name: "Toggle",
    description:
      "Pressable toggle button and toolbar toggle group built on UI SDK with single or multiple selection, roving focus, and click audio.",
    file: "components/ui/toggle.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["toggle button", "toggle group", "formatting toolbar", "pressed button", "ui sdk toggle"],
  },
  summary: "Pressable toggle button and toolbar group with single or multi-select.",
  seo: {
    title: "Toggle",
    description:
      "Animated React Toggle and ToggleGroup built on @ui-sdk/react with press-spring feedback, roving focus, and optional click audio.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/toggle for standalone pressed buttons and toolbar ToggleGroup clusters. Inherits shared variant and size styling from ToggleGroup and plays optional tactile click audio.",
    useWhen: [
      "Formatting toolbars (bold, italic, underline) or view flags where buttons stay pressed until pressed again.",
      "Single-choice or multi-choice button strips where arrow keys move focus before Space or Enter activates an item.",
    ],
    accessibility:
      "Renders native button elements with aria-pressed and type='button'. ToggleGroup uses role='group' with a single tab stop, arrow-key focus movement, Home/End navigation, and aria-disabled support.",
    faq: [
      {
        question: "When should I use ToggleGroup instead of SegmentedControl or Radio?",
        answer:
          "Use ToggleGroup for toolbar actions where multiple toggles can stay pressed or where arrow keys should move focus without immediately changing selection.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
