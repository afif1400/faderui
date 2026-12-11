import { defineCatalogItem } from "@/lib/catalog/types";

export const dropSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "drop",
    name: "Drop",
    description: "Grounded weighted landing cue when releasing a dragged item into a target slot.",
    file: "lib/sounds/drop.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["drop sound", "drag end audio", "landing thud", "web audio drop"],
  },
  summary: "Grounded landing cue when dropping a dragged item into place.",
  seo: {
    title: "Drop Sound",
    description: "Zero-dependency Web Audio landing cue for React drag-and-drop targets, file drops, and sortable lists.",
  },
  about: {
    overview: "Combines a low-pass contact thud, a weighted downward sine body from 320 Hz to 118 Hz, and a soft settle click at 18 ms so dropped items feel firmly seated.",
    useWhen: [
      "Releasing a dragged card into a column, reordering a list item, or dropping files onto an upload zone.",
      "Paired with pickUpSound for complete drag-and-drop tactile feedback.",
    ],
    accessibility: "Announce the final drop position with a live region and keep audio opt-in through SoundProvider.",
    faq: [
      {
        question: "How can I make heavier items sound weightier on drop?",
        answer: "Pass a slightly lower pitch such as { pitch: 0.88 } on play() to deepen the landing thud.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
