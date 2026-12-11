import { defineCatalogItem } from "@/lib/catalog/types";

export const progressMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "progress",
    name: "Progress",
    description:
      "Determinate and indeterminate progress bar built on UI SDK with smooth glide indicator motion, accent/primary/success variants, label, and formatted value.",
    file: "components/ui/progress.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["progress bar", "indeterminate progress", "loading bar", "task progress", "ui sdk progress"],
  },
  summary: "Determinate and indeterminate progress bar with smooth indicator motion.",
  seo: {
    title: "Progress",
    description:
      "Animated React Progress bar built on @ui-sdk/react with determinate glide motion, indeterminate shimmer, variant tones, and formatted values.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/progress to display task completion on Fader UI's critically damped glide spring. Supports determinate bounds, indeterminate shimmer animation when value is null, accent/primary/success variants, and locale-aware value formatting.",
    useWhen: [
      "Tracking finite uploads, exports, build jobs, or multi-step setup tasks toward completion.",
      "Showing an ongoing indeterminate wait state when total duration is unknown.",
    ],
    accessibility:
      "Exposes role='progressbar' named by ProgressLabel or aria-label, clamps aria-valuenow within min/max, omits aria-valuenow while indeterminate, and switches to a calm static fill under reduced motion.",
    faq: [
      {
        question: "How do I put Progress into an indeterminate state?",
        answer: "Pass value={null} or omit value so UI SDK marks every part with data-indeterminate and activates the sweeping track highlight.",
      },
      {
        question: "When should I use Progress versus Meter?",
        answer: "Use Progress for a task working toward completion; use Meter for a scalar measurement within a known range such as storage quota or battery level.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
