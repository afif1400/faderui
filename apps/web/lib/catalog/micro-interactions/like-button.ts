import { defineCatalogItem } from "@/lib/catalog/types";

export const likeButtonMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "like-button",
    name: "Like Button",
    description: "Tactile favorite micro-interaction with spring heart pop, radial spark burst, rolling count transition, and UI SDK agent support.",
    file: "components/micro/like-button.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["favorite button", "heart button", "like toggle", "micro interaction"],
  },
  summary: "Tactile like toggle with spring heart pop, sparks, and rolling count.",
  seo: {
    title: "Like Button",
    description: "Animated React LikeButton micro-interaction with spring heart pop, radial burst, rolling counter, reduced-motion safety, and UI SDK agent actions.",
  },
  about: {
    overview: "Uses a focused UI SDK custom primitive for controlled or uncontrolled liked state, layered with a spring heart pop, six radial sparks, an odometer count swap, and hover-capable guards.",
    useWhen: [
      "Bookmarking, favoriting, or reacting to items in feeds, galleries, and cards.",
      "Binary reaction toggles that deserve celebratory tactile feedback without blocking interaction.",
    ],
    accessibility: "Exposes aria-pressed and one localized label via useMessages that stays the same when liked, strips radial sparks and vertical count travel under reduced motion, and exposes toggle and setLiked to UI SDK agents.",
    faq: [
      {
        question: "Can LikeButton be controlled from server or form state?",
        answer: "Yes. Pass liked and onLikedChange to control state externally, or defaultLiked for uncontrolled usage.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "An animated heart or favorite toggle button",
      install: ["like-button"],
      avoid: "Use `switch` for binary settings.",
    },
  ],
});
