import { defineCatalogItem } from "@/lib/catalog/types";

export const tabsMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "tabs",
    name: "Tabs",
    description: "Animated tabs built on UI SDK with a spring-gliding indicator, pill or underline variants, keyboard arrow navigation, and panel transitions.",
    file: "components/ui/tabs.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["tab bar", "animated tabs", "pill tabs", "underline tabs"],
  },
  summary: "Tabs with a spring-gliding indicator in pill or underline styles.",
  seo: {
    title: "Tabs",
    description: "Animated React Tabs built on @ui-sdk/react with a spring-gliding TabsIndicator, pill and underline variants, and full keyboard support.",
  },
  about: {
    overview: "Wraps @ui-sdk/react/tabs so TabsIndicator glides smoothly across tabs using UI SDK's measured CSS variables on Fader UI's layout spring. Supports both pill and underline variants as props.",
    useWhen: [
      "Switching between closely related views or settings sections that share the same container.",
      "Horizontal or vertical tab lists where a sliding active indicator reinforces spatial orientation.",
    ],
    accessibility: "Implements WAI-ARIA tablist, tab, and tabpanel roles with Left/Right (or Up/Down in vertical mode) arrow navigation, Home/End jumps, and reduced-motion instant indicator snapping.",
    faq: [
      {
        question: "How do I switch between pill and underline styles?",
        answer: "Pass variant='pill' (default) or variant='underline' on the root Tabs component.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "Animated tabs with a sliding active indicator",
      install: ["tabs"],
      avoid: "Use `select` when choosing a single form value from a compact popup list.",
    },
  ],
});
