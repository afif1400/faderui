import { defineCatalogItem } from "@/lib/catalog/types";

export const toggleOnSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "toggle-on",
    name: "Toggle On",
    description: "Bright upward mechanical throw for switching a setting or feature on.",
    file: "lib/sounds/toggle-on.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["toggle on sound", "switch on", "enable sound", "web audio toggle"],
  },
  summary: "Bright upward mechanical throw for switching settings on.",
  seo: {
    title: "Toggle On Sound",
    description: "Zero-dependency Web Audio toggle-on preset for React switches, checkboxes, and feature toggles.",
  },
  about: {
    overview: "Combines a crisp 3 kHz mechanical transient, an octave upward sine sweep from 340 Hz to 680 Hz, and a soft 1.02 kHz harmonic tail to signal activation.",
    useWhen: [
      "Enabling switches, checkboxes, bookmarks, and active filter modes.",
      "Paired with toggleOffSound so on and off states are unmistakable by ear.",
    ],
    accessibility: "Keep audio secondary to visible switch position and aria-checked state, and respect SoundProvider mute.",
    faq: [
      {
        question: "How is toggleOnSound different from snapSound?",
        answer: "toggleOnSound has a brighter harmonic accent tailored specifically for turning a control on, paired directly with toggleOffSound.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
