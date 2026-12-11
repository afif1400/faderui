import { defineCatalogItem } from "@/lib/catalog/types";

export const carouselMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "carousel",
    name: "Carousel",
    description:
      "Smooth native-scrolling horizontal and vertical carousel built on UI SDK with prev/next buttons, pill indicators, keyboard paging, and opt-in sound.",
    file: "components/ui/carousel.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["carousel", "slider gallery", "scroll snap carousel", "vertical carousel", "ui sdk carousel"],
  },
  summary: "Native-scrolling carousel with controls, indicators, and reduced motion.",
  seo: {
    title: "Carousel",
    description:
      "Accessible React Carousel built on @ui-sdk/react with horizontal or vertical scroll snap, keyboard paging, pill indicators, and opt-in sound.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/carousel with tactile step controls, morphing pill indicators, an optional CSS-driven progress bar, localized labels, reduced-motion safety, and opt-in pitch-shifted tick audio.",
    useWhen: [
      "Browsing product photography, feature highlights, or media galleries one view at a time.",
      "Building swipeable horizontal or vertical slide strips that still honor native scroll snap and keyboard navigation.",
    ],
    accessibility:
      "Follows the WAI-ARIA carousel pattern with a named region, slide groups labelled by position, inert off-screen slides, focusable disabled end buttons, and a single-tab-stop indicator tablist.",
    faq: [
      {
        question: "How do I switch the carousel to vertical scrolling?",
        answer:
          "Set orientation='vertical' on Carousel and give CarouselViewport an explicit height. Previous and Next automatically switch to vertical chevrons and Up/Down arrow keys.",
      },
      {
        question: "How does Carousel behave under reduced motion?",
        answer:
          "UI SDK pages immediately without spring scroll animation and prevents autoplay from starting automatically when prefers-reduced-motion is enabled.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
