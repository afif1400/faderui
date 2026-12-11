import { defineCatalogItem } from "@/lib/catalog/types";

export const statusDotMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "status-dot",
    name: "Status Dot",
    description:
      "Animated live-status indicator pill for online, busy, away, offline, and syncing states with reduced-motion-safe pulse and label transitions.",
    file: "components/micro/status-dot.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["status dot", "presence indicator", "live badge", "micro interaction"],
  },
  summary: "Live-status indicator pill with reduced-motion-safe pulse and label swaps.",
  seo: {
    title: "Status Dot",
    description:
      "Animated React StatusDot micro-interaction for online, busy, away, offline, and syncing states with reduced-motion pulse control and localized labels.",
  },
  about: {
    overview:
      "Pairs registered semantic color tokens with an ambient Motion pulse halo on active states and spring label swaps when status changes.",
    useWhen: [
      "Presence indicators on team avatars, workspace headers, and collaboration bars.",
      "Service health and background sync pills in dashboards and deployment views.",
    ],
    accessibility:
      "Renders with role status and localized default labels via useMessages, supplies an accessible status label when showLabel is false, and disables the ambient pulse under reduced motion.",
    faq: [
      {
        question: "Which states animate an ambient pulse halo?",
        answer:
          "Online and syncing states pulse when pulse is true and reduced motion is off. Busy, away, and offline stay calm.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
