import { defineCatalogItem } from "@/lib/catalog/types";

export const diffSliderMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "diff-slider",
    name: "Diff Slider",
    description:
      "Before and after comparison with a draggable handle, arrow-key stepping, a tactile snap detent at the centre, opt-in sound, and UI SDK agent actions.",
    file: "components/micro/diff-slider.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: ["diff slider", "before after slider", "image comparison", "compare slider", "micro interaction"],
  },
  summary: "Before and after comparison handle with a snap detent at the centre.",
  seo: {
    title: "Diff Slider",
    description:
      "Animated React DiffSlider micro-interaction for before and after comparisons with pointer drag, keyboard stepping, a centre snap detent, sounds, and agent actions.",
  },
  about: {
    overview:
      "A focused UI SDK primitive follows the pointer with bindDrag from the first press, snaps to the centre within a small threshold, and moves the reveal with transforms only, so the compared content never reflows.",
    useWhen: [
      "Showing an edit, a redesign, or a filter against the original.",
      "Visual diffs in review tools where people scrub between two versions.",
    ],
    accessibility:
      "The handle is a labelled slider with aria-valuenow from 0 to 100 and a localized aria-valuetext that names both sides. Arrow keys step, Shift and Page Up or Page Down move ten, Home and End show one side, and a step that would cross the centre stops on it. The compared content is hidden from assistive technology, so give the root an aria-label that describes it. The focus ring shows for the keyboard and stays off during a mouse or touch drag, and each corner tag fades out when its own side is almost covered.",
    faq: [
      {
        question: "Can I compare any content, not only images?",
        answer:
          "Yes. before and after take any React nodes: images, rendered components, code, or charts. Both fill the same box.",
      },
      {
        question: "Why does the handle stop at the centre?",
        answer:
          "The centre is the even split people return to most. A drag within snapThreshold lands on it with a detent, and a key step that would pass it stops there first.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-13" },
  picker: [
    {
      ask: "A before and after comparison slider for images or UI",
      install: ["diff-slider"],
      avoid: "Use `slider` for picking a numeric value and `resizable` for adjustable panes.",
    },
  ],
});
