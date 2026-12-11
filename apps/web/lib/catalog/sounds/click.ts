import { defineCatalogItem } from "@/lib/catalog/types";

export const clickSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "click",
    name: "Click",
    description: "Crisp synthesized button click built with a short filtered noise transient and damped sine body.",
    file: "lib/sounds/click.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["button sound", "ui click", "web audio click", "tactile sound"],
  },
  summary: "Crisp synthesized button click with zero audio files.",
  seo: {
    title: "Click Sound",
    description: "Zero-dependency Web Audio button click preset for React with volume, pitch, and SoundProvider mute support.",
  },
  about: {
    overview: "Synthesizes a short tactile click by pairing a 2.4 kHz bandpass noise transient with a fast-decaying sine body. Runs directly on Web Audio with no audio files to download.",
    useWhen: [
      "Opt-in tactile feedback on primary buttons and toolbar triggers.",
      "Interactive playgrounds or studio interfaces where subtle audio reinforces physical presses.",
    ],
    accessibility: "Sound is always opt-in and never replaces visible or assistive feedback. Wrap your app in SoundProvider with enabled={false} to honor user mute controls globally.",
    faq: [
      {
        question: "Does clickSound load an MP3 or WAV file?",
        answer: "No. It synthesizes the transient and body in memory with the browser Web Audio API.",
      },
      {
        question: "Is it safe to import during server-side rendering?",
        answer: "Yes. Calling clickSound.play() outside a browser silently no-ops without touching AudioContext.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A crisp synthesized UI button click sound with zero audio files",
      install: ["click"],
      avoid: "Use `tick` for slider detents and `snap` for toggles or checkboxes.",
    },
  ],
});
