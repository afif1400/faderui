import { defineCatalogItem } from "@/lib/catalog/types";

export const scrubNumberMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "scrub-number",
    name: "Scrub Number",
    description:
      "Studio-style drag-to-scrub number field with Shift coarse and Alt fine steps, spinbutton keyboard stepping, live notch and detent ticks, and UI SDK agent actions.",
    file: "components/micro/scrub-number.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: ["scrub number", "drag to scrub", "number scrubber", "spinbutton", "micro interaction"],
  },
  summary: "Drag-to-scrub number field with fine and coarse modifiers and tactile ticks.",
  seo: {
    title: "Scrub Number",
    description:
      "Animated React ScrubNumber micro-interaction: drag sideways to change a value, Shift and Alt modifiers, keyboard stepping, Web Audio ticks, and agent actions.",
  },
  about: {
    overview:
      "A focused UI SDK primitive follows the pointer with bindDrag and pointer lock, turns horizontal travel into steps on a fine grid, and shares one change path with the arrow keys and agent actions. A field with both a min and a max shows a fill for its place in the range; a field without them shows a ruler that slides one tick for each step.",
    useWhen: [
      "Dense inspector panels in design, audio, and video tools where values are tuned by feel.",
      "Numeric settings that benefit from both quick coarse sweeps and precise fine adjustments.",
    ],
    accessibility:
      "Renders a labelled spinbutton with aria-valuenow, optional aria-valuemin and aria-valuemax, a localized aria-valuetext with the unit, and a description of the drag and modifier keys. Arrow keys step, Shift and Page Up or Page Down take the coarse step, Alt takes the fine step, and Home and End jump to the bounds when they exist. The focus ring shows for the keyboard and stays off during a mouse drag.",
    faq: [
      {
        question: "What do Shift and Alt do while scrubbing?",
        answer:
          "Shift takes the coarse step (step × 10 by default) and Alt the fine step (step ÷ 10), both while dragging and with the arrow keys.",
      },
      {
        question: "When do the sounds play?",
        answer:
          "Only with sound enabled and only for a person's own drag or key press: a notch for each step and a detent at a bound or a coarse mark. Agent changes and mounting stay silent.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-13" },
  picker: [
    {
      ask: "A drag-to-scrub number field for an inspector or studio panel",
      install: ["scrub-number"],
      avoid: "Use `number-input` for a typed field with plus and minus buttons and `slider` for a visible track.",
    },
  ],
});
