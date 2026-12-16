import { defineCatalogItem } from "@/lib/catalog/types";

export const stepperMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "stepper",
    name: "Stepper",
    description:
      "Multi-step workflow bar in horizontal and vertical layouts with a spring progress rail, completion checkmarks, keyboard navigation, opt-in sound, and UI SDK agent actions.",
    file: "components/ui/stepper.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: [
      "stepper",
      "multi-step",
      "wizard bar",
      "workflow progress",
      "vertical stepper",
      "progress rail",
    ],
  },
  summary: "Horizontal and vertical workflow stepper with a spring progress rail.",
  seo: {
    title: "Stepper",
    description:
      "Animated React Stepper built on @ui-sdk/core and Motion with horizontal and vertical layouts, spring progress rail, completion states, and agent actions.",
  },
  about: {
    overview:
      "Guides visitors through ordered multi-step workflows with a transform-only spring progress rail, animated checkmarks on completed steps, optional linear locking, and a UI SDK primitive for programmatic navigation.",
    useWhen: [
      "Showing progress and direct navigation across onboarding, checkout, setup, or deployment workflows.",
      "Exposing programmatic goTo, next, previous, complete, and reset actions through createAgent().",
    ],
    accessibility:
      "Renders a labelled navigation landmark with an ordered step list, marks the active step with aria-current=\"step\", supports arrow-key and Home/End focus movement matching orientation, localizes step announcements via useMessages, and honors prefers-reduced-motion.",
    faq: [
      {
        question: "How do I enforce sequential completion?",
        answer:
          "Pass linear={true} to block clicking or agent-jumping past the next incomplete step until the preceding step is marked complete.",
      },
      {
        question: "Does the progress rail animate layout properties?",
        answer:
          "No. The rail animates GPU-composited scaleX (horizontal) or scaleY (vertical) on SPRING_LAYOUT and snaps cleanly under prefers-reduced-motion.",
      },
    ],
  },
  picker: [
    {
      ask: "stepper, multi-step wizard bar, horizontal or vertical workflow steps",
      install: ["stepper"],
      avoid: "Avoid `progress` or `timeline` when users need clickable workflow steps with completion state.",
    },
  ],
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-16" },
});
