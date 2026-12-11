import { defineCatalogItem } from "@/lib/catalog/types";

export const magneticButtonMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "magnetic-button",
    name: "Magnetic Button",
    description:
      "Tactile cursor-attracted button built on @ui-sdk/react/button, guarded by hover-capability detection, reduced motion, and optional click sound.",
    file: "components/micro/magnetic-button.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["magnetic button", "cursor follow button", "hover micro interaction", "ui sdk button"],
  },
  summary: "Cursor-attracted button built on UI SDK Button with hover and motion guards.",
  seo: {
    title: "Magnetic Button",
    description:
      "Tactile React MagneticButton micro-interaction built on @ui-sdk/react/button with spring pointer attraction, hover-capable guards, and reduced-motion safety.",
  },
  about: {
    overview:
      "Combines @ui-sdk/react/button with spring-smoothed pointer tracking measured against a static wrapper so the button tracks the cursor smoothly without jitter.",
    useWhen: [
      "Primary hero calls to action, focal toolbar triggers, or celebratory interactive surfaces.",
      "High-emphasis actions on desktop pointer devices that should fall back cleanly on touch screens.",
    ],
    accessibility:
      "Inherits UI SDK Button keyboard activation, async pending announcements, and agent press actions while disabling magnetic travel on touch devices and under reduced motion.",
    faq: [
      {
        question: "What happens on touch devices or with reduced motion enabled?",
        answer:
          "Pointer attraction turns off automatically via useHoverCapable and useReducedMotion, leaving a crisp accessible UI SDK button.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
