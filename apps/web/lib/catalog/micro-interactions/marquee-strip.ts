import { defineCatalogItem } from "@/lib/catalog/types";

export const marqueeStripMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "marquee-strip",
    name: "Marquee Strip",
    description:
      "Restrained infinite ticker that pauses on hover and on focus within, has a pause button, lays out statically under reduced motion, and exposes UI SDK agent actions.",
    file: "components/micro/marquee-strip.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: ["marquee", "ticker", "infinite scroll strip", "news ticker", "micro interaction"],
  },
  summary: "Restrained infinite ticker with pause on hover, focus, and a button.",
  seo: {
    title: "Marquee Strip",
    description:
      "React MarqueeStrip micro-interaction: a restrained ticker that pauses on hover, focus, and a button, goes static under reduced motion, and takes agent actions.",
  },
  about: {
    overview:
      "Scrolls the items and hidden copies of them with one linear Motion animation on the transform, so the Speed fader slows it like any other motion. One copy is enough when the items are wider than the strip; shorter content gets as many as it takes to fill it, so the loop never shows a gap. Every copy is aria-hidden and inert, so assistive technology and the Tab order see each item once.",
    useWhen: [
      "Status lines, release notes, or short announcements that are nice to see but never required reading.",
      "Landing strips of short text items where a static row would overflow.",
    ],
    accessibility:
      "The strip is a labelled group with a pause and play button, so motion that runs longer than five seconds can be stopped (WCAG 2.2.2). It also holds still while the items are hovered or one of them has focus; the button itself does not hold it, so Play starts the scroll at once. Under prefers-reduced-motion it renders one static wrapping list with no animation and no button. At a speed of 0 nothing scrolls, so the button is left out there too, and agent pause or play actions fail with a clear error.",
    faq: [
      {
        question: "Can items inside the strip be links?",
        answer:
          "Yes. Only the first copy is focusable; focusing an item holds the strip still so it can be read and activated.",
      },
      {
        question: "What happens under reduced motion?",
        answer:
          "Nothing moves: the items wrap onto lines in place, the pause button is not rendered, and agent pause or play actions fail with a clear error.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-17" },
  picker: [
    {
      ask: "A scrolling marquee or ticker strip of short status items",
      install: ["marquee-strip"],
      avoid: "Use `carousel` for slides people page through and `toast` for one-off notifications.",
    },
  ],
});
