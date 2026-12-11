import { defineCatalogItem } from "@/lib/catalog/types";

export const preferencesMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "preferences",
    name: "Preferences",
    description: "Non-visual experimental helper built on UI SDK that syncs persisted user preferences to data attributes for CSS and React.",
    file: "components/ui/preferences.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["user preferences", "data attributes", "local storage", "ui sdk preferences"],
  },
  summary: "Non-visual scope that mirrors user preferences to data attributes.",
  seo: {
    title: "Preferences",
    description: "React Preferences wrapper and usePreference hook built on @ui-sdk/react/preferences (experimental) for synced data-attribute state.",
  },
  about: {
    overview: "Wraps @ui-sdk/react/preferences (marked @experimental in UI SDK 0.1.0-beta.25) and re-exports createPreference, usePreference, and storage adapters so CSS rules and React state stay in sync.",
    useWhen: [
      "Scoping display preferences such as list vs grid layout, density, or sidebar width to a subtree or page.",
      "Persisting lightweight UI choices in localStorage or sessionStorage without flash or layout wrapper divs.",
    ],
    accessibility: "Renders with display: contents so it introduces no extra DOM box or landmark. Pair with accessible Button, Switch, or Tabs controls to toggle preference values.",
    faq: [
      {
        question: "Does Preferences add visual styling or animations?",
        answer: "No. Preferences is a non-visual state and data-attribute helper; your controls and CSS respond to its data-* attributes.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
