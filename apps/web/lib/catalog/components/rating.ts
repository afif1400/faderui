import { defineCatalogItem } from "@/lib/catalog/types";

export const ratingMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "rating",
    name: "Rating",
    description:
      "Animated star rating isolating UI SDK's rating primitive with whole or half stars, hover previews, read-only averages, and localized labels.",
    file: "components/ui/rating.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["star rating", "half star rating", "review score", "rating input", "ui sdk rating"],
  },
  summary: "Interactive star rating with half-star steps, previews, and read-only mode.",
  seo: {
    title: "Rating",
    description:
      "Animated React Rating built on @ui-sdk/react with whole or half stars, pointer preview, read-only averages, and localized labels.",
  },
  about: {
    overview:
      "Isolates UI SDK's rating primitive behind Fader UI props. Renders fractional star fills via --rating-fill clip paths, supports half-star precision, hover previews, read-only averages, and ascending tick audio.",
    useWhen: [
      "Collecting review scores, satisfaction ratings, or quality feedback inside forms or popovers.",
      "Displaying fractional average scores in read-only mode as a single accessible image.",
    ],
    accessibility:
      "Uses the WAI-ARIA radio group pattern for interactive ratings with localized value labels via useMessages and switches to role='img' with zero focusable descendants when readOnly is set.",
    faq: [
      {
        question: "How do I enable half-star selection?",
        answer:
          "Pass step={0.5} on Rating. Each star splits into two radio targets and clips its filled icon cleanly at 50%.",
      },
      {
        question: "How do I localize star announcements?",
        answer:
          "Pass labels={{ valueLabel, readOnlyLabel }} or wrap your app in LocaleProvider with messages under the 'rating' namespace.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
