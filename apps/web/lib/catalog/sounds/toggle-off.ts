import { defineCatalogItem } from "@/lib/catalog/types";

export const toggleOffSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "toggle-off",
    name: "Toggle Off",
    description: "Relaxed downward mechanical return paired with toggle-on for turning settings off.",
    file: "lib/sounds/toggle-off.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["toggle off sound", "switch off", "disable sound", "web audio toggle"],
  },
  summary: "Relaxed downward mechanical return for switching settings off.",
  seo: {
    title: "Toggle Off Sound",
    description: "Zero-dependency Web Audio toggle-off preset for React switches, checkboxes, and mute toggles.",
  },
  about: {
    overview: "Pairs a warmer 1.9 kHz bandpass click with a low-pass filtered downward sine sweep from 540 Hz to 260 Hz so disabling a setting settles cleanly.",
    useWhen: [
      "Disabling switches, unchecking options, and clearing active toggles.",
      "Paired with toggleOnSound for clear directional binary feedback.",
    ],
    accessibility: "Always reflect off states visually and via aria-checked or aria-pressed attributes.",
    faq: [
      {
        question: "Can toggleOffSound still play when muting an app?",
        answer: "Call toggleOffSound.play() before updating SoundProvider enabled={false} if you want a final confirmation click before silence.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
