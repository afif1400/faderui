import { defineCatalogItem } from "@/lib/catalog/types";

export const breadcrumbMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "breadcrumb",
    name: "Breadcrumb",
    description:
      "Navigation trail with links and the current page. A long path keeps its first and last pages and folds the middle into a menu, and crumbs slide as the path changes. Agents can read the path and go to any page of it.",
    file: "components/ui/breadcrumb.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["breadcrumb", "breadcrumbs", "navigation trail", "path", "nav", "collapsed breadcrumb"],
  },
  summary: "Navigation trail that folds its middle into a menu and slides as you move.",
  seo: {
    title: "Breadcrumb",
    description:
      "Animated React Breadcrumb with router links, a menu for the middle of long paths, sliding crumbs, a nav landmark with aria-current, and agent actions.",
  },
  about: {
    overview:
      "Pass the trail as a list and the last entry becomes the current page. When the path grows past its limit, the middle pages move into a menu behind three dots that turn as it opens. Crumbs slide in as you go deeper and leave as you go back, while the rest glide into place. An agent sees the whole path, hidden pages too, and goes to one by its name.",
    useWhen: [
      "File browsers, docs and settings where pages sit several levels deep.",
      "Product pages where people jump back to a category they did not come from.",
      "Apps where an assistant has to know where the person is and move them up.",
    ],
    accessibility:
      "The trail is a nav landmark named Breadcrumb with an ordered list, and the current page carries aria-current. Every crumb is a real link, so opening one in a new tab works. The menu opens with Enter or Space and moves with the arrow keys. When a pressed link turns into the current page, focus stays on it. Reduced motion fades crumbs without sliding.",
    faq: [
      {
        question: "How do I use it with my router?",
        answer:
          "Pass renderLink and return your router's link, such as a Next.js or TanStack Link with the item's href. The crumbs in the trail and in the menu both use it.",
      },
      {
        question: "Can I change pages without following the link?",
        answer:
          "Yes. onNavigate gets the crumb and its details; call details.cancel() and the browser stays where it is while your code moves.",
      },
      {
        question: "When do pages fold into the menu?",
        answer:
          "When the trail is longer than maxItems, which is 4 by default and counts the menu. The smallest limit is 3, for the first page, the menu and the current page, so a smaller number counts as 3 and a trail of three pages never folds. The menu always holds at least two pages.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a trail that shows where the page sits, breadcrumbs",
      install: ["breadcrumb"],
      avoid: "Avoid `pagination` for a path; it moves between pages of one list.",
    },
  ],
});
