import { defineCatalogItem } from "@/lib/catalog/types";

export const navigationMenuMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "navigation-menu",
    name: "Navigation Menu",
    description:
      "Site navigation landmark built on UI SDK with directional viewport motion, active indicator, horizontal and vertical modes, and instant Escape.",
    file: "components/ui/navigation-menu.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "navigation menu",
      "navbar",
      "mega menu",
      "site navigation",
      "ui sdk navigation menu",
    ],
  },
  summary: "Disclosure navigation bar with directional viewport and gliding indicator.",
  seo: {
    title: "Navigation Menu",
    description:
      "Animated React NavigationMenu built on @ui-sdk/react with directional panel transitions, gliding active indicator, vertical mode, and reduced-motion safety.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/navigation-menu with a resizing top-layer viewport, logical directional content slides, a spring-gliding active indicator, and instant keyboard dismissal.",
    useWhen: [
      "Top-level site headers and mega-menus grouping related documentation or product links under hover and click triggers.",
      "Vertical sidebar navigation where sections expand into adjacent link panels without replacing page layout.",
    ],
    accessibility:
      "Follows the WAI-ARIA disclosure navigation pattern using a nav landmark, standard link semantics, arrow-key and Tab traversal, aria-current='page' on active links, and Escape dismissal.",
    faq: [
      {
        question: "Can I use NavigationMenu without a shared NavigationMenuViewport?",
        answer:
          "Yes. Omit NavigationMenuViewport and each NavigationMenuContent automatically renders as its own collision-aware popup anchored to its trigger.",
      },
      {
        question: "How does NavigationMenu integrate with client-side routers?",
        answer:
          "Pass your router link via the render prop on NavigationMenuLink (for example render={<Link to='/docs' />}) and set current when the route matches.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
