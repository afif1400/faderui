import { defineCatalogItem } from "@/lib/catalog/types";

export const pickUpSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "pick-up",
    name: "Pick Up",
    description: "Buoyant lift-off cue when grabbing a draggable card, row, or canvas node.",
    file: "lib/sounds/pick-up.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["drag start sound", "pick up audio", "grab sound", "web audio drag"],
  },
  summary: "Buoyant lift-off cue for grabbing draggable cards and items.",
  seo: {
    title: "Pick Up Sound",
    description: "Synthesized Web Audio lift-off preset for React drag-and-drop grabs, kanban cards, and sortable lists.",
  },
  about: {
    overview: "Pairs a light grip transient at 2.6 kHz with an upward sine lift from 300 Hz to 580 Hz and a delicate rising overtone so picked-up items feel elevated.",
    useWhen: [
      "Starting a drag gesture on sortable list rows, kanban cards, or canvas nodes.",
      "Paired with dropSound to bracket drag-and-drop interactions.",
    ],
    accessibility: "Always announce keyboard drag pickup via an ARIA live region alongside audio feedback.",
    faq: [
      {
        question: "Should pickUpSound also play on keyboard drag pickup?",
        answer: "Yes. Triggering it on both pointer grab and Space or Enter pickup keeps feedback consistent.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
