import { defineCatalogItem } from "@/lib/catalog/types";

export const detentSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "detent",
    name: "Detent",
    description: "Weighted rotary-knob detent for dials, faders, and snapped slider stops.",
    file: "lib/sounds/detent.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["detent sound", "rotary knob", "fader stop", "web audio detent"],
  },
  summary: "Weighted rotary-knob detent for dials, faders, and snapped stops.",
  seo: {
    title: "Detent Sound",
    description: "Synthesized Web Audio rotary detent preset for React dials, sliders, and magnetic fader stops.",
  },
  about: {
    overview: "Blends a 2.6 kHz bandpass click with a low-pass filtered triangle drop from 410 Hz to 195 Hz, giving stepped dials and center detents tactile mass.",
    useWhen: [
      "Center-zero detents on audio faders, balance sliders, and rotary knobs.",
      "Snapping a draggable handle to major grid lines or milestones.",
    ],
    accessibility: "Pair detent audio with aria-valuenow updates and clear visual tick marks. Respect global mute via SoundProvider.",
    faq: [
      {
        question: "When should I pick detentSound over tickSound?",
        answer: "Use detentSound for major stops or weighted knobs, and tickSound or notchSound for lighter, denser increments.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
