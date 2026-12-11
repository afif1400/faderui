import { defineCatalogItem } from "@/lib/catalog/types";

export const dismissSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "dismiss",
    name: "Dismiss",
    description: "Soft downward hush for dismissing toasts, clearing alerts, and cancelling sheets.",
    file: "lib/sounds/dismiss.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["dismiss sound", "close toast", "cancel sound", "web audio dismiss"],
  },
  summary: "Soft downward hush for dismissing toasts and clearing alerts.",
  seo: {
    title: "Dismiss Sound",
    description: "Zero-dependency Web Audio dismiss cue for React toasts, alert banners, and cancelled overlays.",
  },
  about: {
    overview: "Blends a soft 1.2 kHz low-pass air brush with a smooth downward sine glide from 460 Hz to 215 Hz so clearing a toast or banner feels calm and decisive.",
    useWhen: [
      "Closing toast notifications, clearing inbox banners, and cancelling modal dialogs.",
      "Subtle exit feedback when an alert leaves the screen.",
    ],
    accessibility: "Keep dismissal audio lightweight and supplementary to focus restoration when closing overlays.",
    faq: [
      {
        question: "Does dismissSound honor SoundProvider mute?",
        answer: "Yes. Setting enabled={false} or volume={0} on SoundProvider silences dismissSound immediately.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
