import { defineCatalogItem } from "@/lib/catalog/types";

export const softTapSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "soft-tap",
    name: "Soft Tap",
    description: "Gentle cushioned tap built from a low-pass noise puff and damped low sine body.",
    file: "lib/sounds/soft-tap.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["soft tap sound", "gentle click", "mobile tap", "web audio tap"],
  },
  summary: "Gentle cushioned tap for secondary buttons and touch targets.",
  seo: {
    title: "Soft Tap Sound",
    description: "Zero-dependency Web Audio soft tap preset for React cards, secondary buttons, and mobile touch targets.",
  },
  about: {
    overview: "Synthesizes a warm, low-profile tap by combining a 1.1 kHz low-pass noise burst with a soft downward sine sweep. Ideal when a full click feels too sharp.",
    useWhen: [
      "Secondary buttons, list rows, and interactive cards that benefit from subtle touch feedback.",
      "Touch-first or quiet interfaces where harsh high-frequency clicks feel intrusive.",
    ],
    accessibility: "Keep sound strictly opt-in and pair it with visible focus and pressed states. Wrap your app in SoundProvider with enabled={false} to honor global mute.",
    faq: [
      {
        question: "How does softTapSound differ from clickSound?",
        answer: "softTapSound uses a low-pass filtered transient at 1.1 kHz and a lower sine body, giving a muted cushioned feel instead of a crisp metallic click.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
