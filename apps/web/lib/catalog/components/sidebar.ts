import { defineCatalogItem } from "@/lib/catalog/types";

export const sidebarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "sidebar",
    name: "Sidebar",
    description:
      "App navigation down the side of the page with sections, nested items, a gliding active marker, counts, a header and footer, a collapse to an icon rail with tooltips, a drawer on small screens, router links, and agent actions.",
    file: "components/ui/sidebar.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["sidebar", "side navigation", "app shell", "nav rail", "collapsible sidebar", "navigation drawer"],
  },
  summary: "App navigation with nested items, a gliding marker, an icon rail and a drawer.",
  seo: {
    title: "Sidebar",
    description:
      "Animated React sidebar: sections, nested items, gliding active marker, counts, icon rail with tooltips, drawer on phones, router links and agent actions.",
  },
  about: {
    overview:
      "Sidebar holds an app's navigation in sections, with nested items that fold open, counts, and a header and footer for the workspace and the account. The marker glides to the item that is active. Collapse it with its button or a shortcut and it slides down to an icon rail: only its edge moves, the icons stay where they were, and each one gets a tooltip. Below a width you choose it becomes a drawer. Items with an href render through `renderLink`, so they work with any router.",
    useWhen: [
      "The main navigation of an app or dashboard with more than a handful of places.",
      "Settings or docs areas whose pages group into sections and sub-pages.",
    ],
    accessibility:
      "The sidebar is a navigation landmark named by its label. The active item has aria-current, groups are buttons with aria-expanded, and disabled items stay focusable with aria-disabled so they can be explained. In the rail every item keeps its name and shows it as a tooltip on hover and focus. The collapse button changes its name with its state and lists its shortcut in aria-keyshortcuts. On small screens a menu button opens the items in a drawer that traps focus and closes with Escape.",
    faq: [
      {
        question: "Does collapsing animate the page's layout?",
        answer:
          "No. The sidebar's width changes once; the panel and, when you pass the page as children, the page beside it move by transform, so the browser lays the page out once per collapse instead of on every frame.",
      },
      {
        question: "How do links work with my router?",
        answer:
          "Pass `renderLink` and spread the props it gets onto your router's link, such as Next.js Link or a TanStack Router Link with `to` set from `href`. The sidebar adds its classes, ref, aria-current and a click handler that marks the item active.",
      },
      {
        question: "What does an agent read and do?",
        answer:
          "Its entry holds the sections with their items, counts and open groups, the active item, whether it is collapsed, and its layout. It can go to an item by label, which presses the real link, collapse or expand it, and open or close the drawer on a small screen.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "app side navigation that collapses to icons and becomes a drawer on phones",
      install: ["sidebar"],
      avoid: "Use `navigation-menu` for a top site menu and `tree` for files or outlines.",
    },
  ],
});
