import { defineCatalogItem } from "@/lib/catalog/types";

export const waveformScrubberMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "waveform-scrubber",
    name: "Waveform Scrubber",
    description:
      "An audio clip as a waveform you can seek in: drag or click, a played and an unplayed part, the time under the pointer, an optional selection with two handles, and markers to jump to. Drawn sharp at any screen density, and as fast for an hour as for a minute.",
    file: "components/ui/waveform-scrubber.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["waveform", "waveform scrubber", "audio scrubber", "audio player", "seek bar", "audio waveform", "peaks", "audio selection"],
  },
  summary: "Seek through a clip on its waveform, with a selection and markers.",
  seo: {
    title: "Waveform Scrubber",
    description:
      "Animated React waveform scrubber: seek by drag or click, hover time preview, a selection with two handles, markers, peaks from an AudioBuffer, and agent actions.",
  },
  about: {
    overview:
      "Waveform Scrubber shows a clip as a row of bars you can seek in. The part already played is solid, the rest is faint, and pointing ahead of the playhead lights the bars a seek would play, halfway, with the time on a tag. A selection has two handles on the strip above and can be drawn there by dragging, and markers sit on the waveform as pins that jump to their point. You pass the peaks, or work them out once from decoded audio with `peaksFromAudioBuffer`. The bars are painted once per size and theme on a canvas at the screen's own density, and each frame only copies them, so an hour-long clip costs a frame what a short one does. Your app keeps the clock and the playback.",
    useWhen: [
      "Players and editors for music, voice notes, podcasts and interviews, where the shape of the sound helps people find their place.",
      "Trimming or looping a part of a recording, with named points such as a verse or a question.",
    ],
    accessibility:
      "The waveform is a slider whose spoken value is the time and the length, such as 1:02 of 3:45. Arrow keys move by a second, Page Up and Page Down by ten, Home and End go to the ends; both sizes can be changed. Each end of the selection is a slider of its own, the clear button is named, and each marker is a button named with its label and time. A finger on the waveform scrubs when it moves sideways and leaves an up or down swipe to the page, and a tap seeks where it lifts. Under reduced motion the playhead stops stretching while you scrub; everything else follows the pointer as it does.",
    faq: [
      {
        question: "Where do the peaks come from?",
        answer:
          "Pass any list of loudness values from 0 to 1, from your server or from `peaksFromAudioBuffer(buffer, count)`, which takes the loudest sample in each slice across every channel. The scrubber fits any length to its width, and scales quiet clips to fill the height unless you set normalize to false.",
      },
      {
        question: "What can an agent do with it?",
        answer:
          "Its entry holds the position and the duration in seconds, the selection, and the markers. It can seek to a time, jump to a marker by its label or id, set the selection and clear it. A time outside the clip, a selection shorter than minRange, a missing marker, a disabled scrubber and a change the app cancels are refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-23" },
  picker: [
    {
      ask: "an audio waveform to seek, select, loop and mark",
      install: ["waveform-scrubber"],
      avoid: "Use `transport-bar` for play and record controls with no waveform and `audio-meter` for a live level.",
    },
  ],
});
