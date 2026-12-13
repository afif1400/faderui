import { defineCatalogItem } from "@/lib/catalog/types";

export const notificationStackMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "notification-stack",
    name: "Notification Stack",
    description:
      "Expandable stacked notification tray with spring fan-out, single-item dismiss, clear-all, keyboard Escape collapse, opt-in sound, and UI SDK agent actions.",
    file: "components/ui/notification-stack.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: [
      "notification stack",
      "stacked notifications",
      "notification tray",
      "expandable alerts",
      "spring fan-out",
    ],
  },
  summary: "Expandable stacked notification tray with spring fan-out and clear-all.",
  seo: {
    title: "Notification Stack",
    description:
      "Animated React Notification Stack built on @ui-sdk/core and Motion with layered collapse, spring fan-out, single dismiss, clear-all, and agent actions.",
  },
  about: {
    overview:
      "Layers incoming alerts into a compact depth-scaled card stack that fans out smoothly on SPRING_LAYOUT when expanded, supporting single dismissal, clear-all, Escape collapse, and full UI SDK agent control.",
    useWhen: [
      "Grouping multiple system notifications, deploy events, or inbox alerts in a compact tray without flooding the viewport.",
      "Exposing programmatic expand, collapse, toggle, dismiss, and clearAll actions through createAgent().",
    ],
    accessibility:
      "Renders a labelled region with aria-expanded on the tray toggle, hides background cards from assistive tech while collapsed, announces dismissals and clear-all via a polite live region, collapses on Escape, and honors prefers-reduced-motion.",
    faq: [
      {
        question: "How many cards peek behind the top notification when stacked?",
        answer:
          "Up to maxStacked cards (default 3) layer behind the newest notification using transform-only Y offsets and scale steps; remaining items stay queued until expanded.",
      },
      {
        question: "How does Notification Stack differ from Toast?",
        answer:
          "Toast renders ephemeral corner overlays that auto-dismiss after a duration, whereas Notification Stack is an inline or tray-mounted inbox that stays inspectable until dismissed or cleared.",
      },
    ],
  },
  picker: [
    {
      ask: "notification stack, expandable notification tray, stacked alerts with clear all",
      install: ["notification-stack"],
      avoid: "Avoid `toast` when notifications should persist in an expandable stacked tray instead of auto-dismissing.",
    },
  ],
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-13" },
});
