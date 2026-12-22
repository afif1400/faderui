import { defineCatalogItem } from "@/lib/catalog/types";

export const knobMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "knob",
    name: "Knob",
    description:
      "Studio rotary knob with vertical or circular drag, Shift for fine control, the wheel while focused, double-click reset, detents that click, a value ring that can start from the centre, a typed value, and agent actions.",
    file: "components/ui/knob.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["knob", "rotary knob", "dial", "rotary slider", "pan knob", "audio knob", "studio control"],
  },
  summary: "Rotary knob with fine drag, detents, a centre-out value ring, and a typed value.",
  seo: {
    title: "Knob",
    description:
      "Animated React rotary knob: vertical or circular drag, Shift fine control, double-click reset, detents with Web Audio ticks, a centre-out ring, and agent actions.",
  },
  about: {
    overview:
      "Knob turns a value through 270 degrees. Drag up and down, or around the dial, and hold Shift for ten times finer control; a mouse keeps turning past the edge of the screen. Detents pull the knob in for a moment, with a firmer tick, so 0 dB or the centre is easy to find. The value ring can start from the middle for pan and boost or cut, its head is a bead that rides the value, and the knurled grip turns with every step. The value under the knob is a field you can type into.",
    useWhen: [
      "Audio, synth and video tools where many values sit side by side in a small space.",
      "Settings that are tuned by feel, such as gain, pan, drive or mix, and also need an exact typed value.",
    ],
    accessibility:
      "The face is a labelled slider with aria-valuenow, aria-valuemin, aria-valuemax and a spoken value that includes the unit, plus a description of the drag and the keys. Arrow keys step, Page Up and Page Down take large steps, Home and End go to the ends, and the typed value is a labelled field. The wheel turns the knob only while it has focus. Under reduced motion the face follows the pointer directly and stops gliding between values.",
    faq: [
      {
        question: "Why does the wheel not turn the knob when I scroll past it?",
        answer:
          "The wheel turns a knob only while it has focus, so scrolling a page full of knobs never changes one by accident. Click or Tab to the knob first.",
      },
      {
        question: "What can an agent do with it?",
        answer:
          "Its entry holds the label, value, min, max and whether it is disabled. It can set a value on the step grid inside the range, step up or down, and reset. A disabled knob, a value outside the range, and a change the app cancels are all refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a rotary knob or dial for audio and synth settings",
      install: ["knob"],
      avoid: "Use `slider` for a plain range in a form and `scrub-number` for a compact inspector field.",
    },
  ],
});
