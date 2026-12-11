import { defineCatalogItem } from "@/lib/catalog/types";

export const toastMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "toast",
    name: "Toast",
    description: "Animated toast notifications built on UI SDK with spring entrance, status icons, undo actions, swipe dismissal, and live-region announcements.",
    file: "components/ui/toast.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["notification", "snackbar", "toast queue", "ui sdk toast"],
  },
  summary: "Queued toast notifications with spring motion, actions, and swipe dismiss.",
  seo: {
    title: "Toast",
    description: "Animated React Toast notifications built on @ui-sdk/react with semantic status icons, undo actions, swipe-to-dismiss, and ARIA live regions.",
  },
  about: {
    overview: "Builds on @ui-sdk/react/toast with Fader UI's popup spring arrival and fast exit. Supports default, success, info, warning, error, and loading states plus scoped queues via createToaster().",
    useWhen: [
      "Confirming background saves, clipboard copies, or reversible actions with an inline Undo button.",
      "Surfacing transient error or status messages without stealing focus from the user's current task.",
    ],
    accessibility: "Announces polite and assertive updates through UI SDK's shared live regions without double-reading, supports F6 focus jump and Escape dismissal, pauses timers on hover or focus, and fades gently under reduced motion.",
    faq: [
      {
        question: "Should I use the global toast() helper or createToaster()?",
        answer: "Place one ToastRegion near your app root for global toast() calls, or pass a createToaster() instance when you want an isolated queue.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "Non-blocking toast notifications with actions",
      install: ["toast"],
      avoid: "Use `dialog` when the user must respond before continuing.",
    },
  ],
});
