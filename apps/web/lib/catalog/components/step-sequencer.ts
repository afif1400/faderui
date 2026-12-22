import { defineCatalogItem } from "@/lib/catalog/types";

export const stepSequencerMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "step-sequencer",
    name: "Step Sequencer",
    description:
      "Drum-machine grid of tracks by steps: press to turn a step on, accent it, or turn it off, drag to paint, a lit playhead from your clock, one Tab stop with arrow keys, and a clear button per track.",
    file: "components/ui/step-sequencer.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["step sequencer", "drum machine", "beat grid", "pattern editor", "music grid", "drum pattern", "sequencer"],
  },
  summary: "Drum-machine grid: press, accent, and paint steps under a lit playhead.",
  seo: {
    title: "Step Sequencer",
    description:
      "Animated React step sequencer: toggle and accent steps, drag to paint, a playhead driven by your clock, grid keys with one Tab stop, and agent actions.",
  },
  about: {
    overview:
      "Step Sequencer lays out a beat as tracks by steps. A press turns a step on, a second press accents it, and a third turns it off; dragging paints whatever the first step became across every step the pointer crosses. On a small touch screen where the grid is wider than its box, a swipe scrolls it and a tap sets a step. A row of LEDs above the grid lights the playing step and lets it fade like a lamp, and the playing column brightens while the steps it fires lift a touch. Each track has a clear button that shows only when there is something to clear. The pattern is plain text, one character a step, so it is easy to save, share, and read. Your app owns the clock and passes back the playing step; the demo plays its pattern with the library's own Web Audio engine once you press play.",
    useWhen: [
      "Drum machines, groove boxes, and music toys.",
      "Any repeating on-off schedule laid out in time, such as lights, reminders, or a practice routine.",
    ],
    accessibility:
      "The sequencer is an ARIA grid with one Tab stop. Arrow keys move between steps and onto each track's clear button, Home and End reach the ends of a row, and each row is headed by its track name. Each step says its number and whether it is on or accented; an accent also carries a diamond mark, so it does not rely on shade alone. Space or Enter moves a step from off to on to accent, and Delete turns it off. Under reduced motion the LEDs and steps change at once, without the fade and lift.",
    faq: [
      {
        question: "What does the pattern look like?",
        answer:
          'One string per track, keyed by its id, with "." for off, "x" for on, and "X" for an accent, such as { kick: "X...x...X...x..." }. Store it, send it, or set it as value.',
      },
      {
        question: "What can an agent do?",
        answer:
          "Its entry lists every track's pattern, the track names, the step count, and the step playing now. It can set one step to on, off, or accent, set a whole track from a pattern string, or clear a track. Steps count from 1, and tracks can be named by id or name. Unknown tracks, steps outside the grid, malformed patterns, a disabled grid, and changes your app cancels are refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a drum machine grid or beat step sequencer",
      install: ["step-sequencer"],
      avoid: "Avoid `data-table` or a grid of `checkbox`es; they cannot paint or show a playhead.",
    },
  ],
});
