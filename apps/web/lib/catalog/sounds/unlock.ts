import { defineCatalogItem } from "@/lib/catalog/types";

export const unlockSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "unlock",
    name: "Unlock",
    description: "Crisp unlatching click followed by an open ascending release tone.",
    file: "lib/sounds/unlock.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["unlock sound", "unlatch audio", "unpin sound", "web audio unlock"],
  },
  summary: "Crisp unlatching release with an open ascending tone.",
  seo: {
    title: "Unlock Sound",
    description: "Zero-dependency Web Audio unlock preset for React unpinning, unlocked states, and panel releases.",
  },
  about: {
    overview: "Starts with a 3.3 kHz bolt-release transient and brief low drop, then opens into a clean rising sine tone from 660 Hz to 880 Hz to convey release.",
    useWhen: [
      "Unlocking a protected control, unpinning a panel, or completing biometric or PIN entry.",
      "Paired with latchSound when toggling between locked and open states.",
    ],
    accessibility: "Pair unlock audio with visible state changes and polite screen-reader announcements.",
    faq: [
      {
        question: "Can unlockSound run during server-side rendering?",
        answer: "Yes. Importing and calling unlockSound.play() outside a browser is a safe no-op.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
