import { defineCatalogItem } from "@/lib/catalog/types";

export const floatingDockMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "floating-dock",
    name: "Floating Dock",
    description:
      "Spring-magnified floating action dock with tooltip labels, roving keyboard focus, automatic reduced-motion safety, opt-in sound, and UI SDK agent actions.",
    file: "components/ui/floating-dock.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: [
      "floating dock",
      "macos dock",
      "action dock",
      "magnified toolbar",
      "icon dock",
    ],
  },
  summary: "Spring-magnified floating action dock with tooltips and roving focus.",
  seo: {
    title: "Floating Dock",
    description:
      "Animated React Floating Dock built on @ui-sdk/core, Tooltip, and Motion with pointer spring magnification, keyboard roving focus, and agent actions.",
  },
  about: {
    overview:
      "Combines pointer-tracked spring magnification (SPRING_MOUSE) with @ui-sdk/react Tooltip labels, a raised circle that glides to the active item, and roving toolbar keyboard navigation while disabling magnification under reduced motion and on touch devices.",
    useWhen: [
      "Offering quick bottom-centered workspace switching, canvas tools, or compact app actions with hover tooltips.",
      "Exposing programmatic select, trigger, next, and previous actions through createAgent().",
    ],
    accessibility:
      "Uses a labelled toolbar landmark with roving ArrowLeft/ArrowRight/Home/End focus across icon buttons, accessible Tooltip labels and shortcuts, aria-pressed active state, and zero magnification when prefers-reduced-motion is active.",
    faq: [
      {
        question: "Does magnification run on touch screens or under reduced motion?",
        answer:
          "No. Magnification is gated behind both useHoverCapable() and !useReducedMotion(), so touch devices and reduced-motion users get crisp static buttons with zero layout or scale jumps.",
      },
      {
        question: "How do tooltips animate between neighbouring dock icons?",
        answer:
          "Each item wraps Fader UI's @ui-sdk/react Tooltip inside a shared TooltipProvider, so tooltips glide across adjacent triggers on Fader UI's tooltip spring and dismiss immediately on Escape.",
      },
    ],
  },
  picker: [
    {
      ask: "floating dock, macOS-style magnified action bar, icon toolbar with tooltips",
      install: ["floating-dock"],
      avoid: "Avoid `toolbar` or `menubar` when you want a floating icon dock with pointer spring magnification.",
    },
  ],
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-31" },
});
