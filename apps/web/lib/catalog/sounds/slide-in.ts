import { defineCatalogItem } from "@/lib/catalog/types";

export const slideInSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "slide-in",
    name: "Slide In",
    description: "Smooth brushed glide for drawers, side sheets, and sliding panels.",
    file: "lib/sounds/slide-in.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["slide sound", "drawer sound", "sheet transition", "web audio slide"],
  },
  summary: "Smooth brushed glide for drawers, side sheets, and panels.",
  seo: {
    title: "Slide In Sound",
    description: "Synthesized Web Audio brushed slide preset for React drawers, side sheets, and sliding navigation panels.",
  },
  about: {
    overview: "Layers a 95 ms filtered air rush, a gentle rising low-pass sine swell, and a delicate arrival click at 55 ms to match drawers gliding to rest.",
    useWhen: [
      "Opening bottom sheets, navigation drawers, and inspector side panels.",
      "Panel transitions that travel across the viewport rather than scaling in place.",
    ],
    accessibility: "Pair with accessible dialog or drawer semantics and keep audio opt-in via SoundProvider.",
    faq: [
      {
        question: "Does slideInSound work cleanly for smaller sheets?",
        answer: "Yes. Pass { pitch: 1.15 } to brighten and tighten the glide for compact panels.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
