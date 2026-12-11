import { defineCatalogItem } from "@/lib/catalog/types";

export const confirmSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "confirm",
    name: "Confirm",
    description: "Warm two-note ascending confirmation chime for completed actions and copies.",
    file: "lib/sounds/confirm.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["success sound", "confirm chime", "copy sound", "web audio success"],
  },
  summary: "Warm two-note confirmation chime for completed actions.",
  seo: {
    title: "Confirm Sound",
    description: "Synthesized Web Audio two-note confirmation chime for React save, copy, and success states.",
  },
  about: {
    overview: "Plays a soft ascending fifth-to-octave pair using a pure sine fundamental and low-pass filtered triangle response, confirming completion without harsh brightness.",
    useWhen: [
      "Copy-to-clipboard confirmation, saved forms, and completed async mutations.",
      "Success toasts where a gentle audio accent reinforces status feedback.",
    ],
    accessibility: "Always accompany audio confirmation with an ARIA live region or visible status update.",
    faq: [
      {
        question: "How do I mute confirmSound globally?",
        answer: "Wrap the tree in SoundProvider with enabled={false} or set volume={0}.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
