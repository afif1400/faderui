import { defineCatalogItem } from "@/lib/catalog/types";

export const audioMeterMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "audio-meter",
    name: "Audio Meter",
    description:
      "Minimal monochrome level meter with segmented bars or an oscilloscope line, a held peak marker, a latching clip indicator, and a UI SDK agent action. It reads levels you pass in and never asks for microphone access.",
    file: "components/micro/audio-meter.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: ["audio meter", "vu meter", "level meter", "oscilloscope", "micro interaction"],
  },
  summary: "Monochrome level meter with bars or a scope line, peak hold, and clip latch.",
  seo: {
    title: "Audio Meter",
    description:
      "React AudioMeter micro-interaction with monochrome segmented bars or an oscilloscope line, peak hold, a clip indicator, and agent actions. No microphone access.",
  },
  about: {
    overview:
      "Reads a level from 0 to 1 (and optional waveform samples) from your app, for example from your own AnalyserNode, and draws it as segmented bars or a single scope line. Fader UI's SoundProvider exposes only mute and volume, not a signal, so the meter is driven by props.",
    useWhen: [
      "Recording, voice, and media tools that show input or output level.",
      "Status surfaces where a calm live signal shows that audio is flowing.",
    ],
    accessibility:
      "Renders a labelled meter with aria-valuenow from 0 to 100 and a localized aria-valuetext with the held peak and clip state. The clip indicator is a button that stays focusable, uses aria-disabled until the signal clips, and a polite live region announces a clip once. The last 15% of the bars are an outlined danger zone that fills solid when the level reaches it. Bars only change opacity and fill, and transitions turn off under reduced motion.",
    faq: [
      {
        question: "Does AudioMeter listen to the microphone or to Fader UI sounds?",
        answer:
          "No. It never requests microphone access. SoundProvider exposes only enabled and volume, so pass level (and samples for the scope) from your own audio graph.",
      },
      {
        question: "How does the clip indicator reset?",
        answer:
          "It latches when level reaches clipAt and stays lit until a person presses it or an agent calls resetClip, which also drops the held peak to the current level.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "An audio level meter, VU meter, or oscilloscope readout",
      install: ["audio-meter"],
      avoid: "Use `meter` for a static gauge such as storage used, and `progress` for task progress.",
    },
  ],
});
