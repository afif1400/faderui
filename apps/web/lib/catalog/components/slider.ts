import { defineCatalogItem } from "@/lib/catalog/types";

export const sliderMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "slider",
    name: "Slider",
    description:
      "Animated single-value and multi-thumb range slider built on UI SDK with formatted readouts, vertical axis support, and pitch-mapped audio.",
    file: "components/ui/slider.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["slider", "range slider", "multi thumb slider", "vertical slider", "ui sdk slider"],
  },
  summary: "Single or multi-thumb range slider with formatted readout and detents.",
  seo: {
    title: "Slider",
    description:
      "Animated React Slider built on @ui-sdk/react supporting single values, multi-thumb ranges, vertical orientation, and pitch-mapped audio.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/slider with Fader UI's accent, fade, and primary track styles. Supports single numbers, multi-thumb ranges, custom Intl.NumberFormat readouts, edge alignment, and pitch-mapped detent ticks.",
    useWhen: [
      "Continuous or stepped controls such as volume, playback speed, zoom, or opacity.",
      "Two-thumb filter ranges such as price bounds or opening hours where handles must stay ordered.",
    ],
    accessibility:
      "Follows the WAI-ARIA slider and multi-thumb slider patterns with native range inputs inside each thumb, Arrow/Page/Shift+Arrow/Home/End stepping, localized thumb labels, and reduced-motion safety.",
    faq: [
      {
        question: "How do I build a range slider with two thumbs?",
        answer:
          "Pass a two-number array to defaultValue or value and render two SliderThumb elements with index={0} and index={1} and descriptive aria-label attributes.",
      },
      {
        question: "When does onValueCommit fire compared to onValueChange?",
        answer:
          "onValueChange fires on every step during a drag or key press, while onValueCommit fires once when the pointer lifts or the key is released.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A single- or dual-thumb range slider with keyboard stepping",
      install: ["slider"],
      avoid: "Use `number-input` for exact numeric typing and `meter` for read-only threshold gauges.",
    },
  ],
});
