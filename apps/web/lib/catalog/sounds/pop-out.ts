import { defineCatalogItem } from "@/lib/catalog/types";

export const popOutSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "pop-out",
    name: "Pop Out",
    description: "Compact downward pop paired with pop-in for closing popovers and chips.",
    file: "lib/sounds/pop-out.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["pop out sound", "popover close", "collapse sound", "web audio pop"],
  },
  summary: "Compact downward pop for closing popovers, menus, and chips.",
  seo: {
    title: "Pop Out Sound",
    description: "Zero-dependency Web Audio downward pop preset for closing React popovers, menus, and removable chips.",
  },
  about: {
    overview: "Mirrors popInSound in reverse with a brisk 42 ms downward sine glide from 540 Hz to 210 Hz and a soft low-pass transient for quick exits.",
    useWhen: [
      "Closing popovers, collapsing dropdown menus, and removing tag chips.",
      "Paired directly with popInSound so open and close transitions feel cohesive.",
    ],
    accessibility: "Keep exit cues shorter and quieter than entrances, and always restore keyboard focus cleanly.",
    faq: [
      {
        question: "Why is popOutSound slightly shorter than popInSound?",
        answer: "In Fader UI motion and audio conventions, exits resolve faster than entrances so interfaces stay snappy.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
