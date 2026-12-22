import { defineCatalogItem } from "@/lib/catalog/types";

export const transportBarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "transport-bar",
    name: "Transport Bar",
    description:
      "Recorder transport with play and pause, stop, record, loop, and bar skips, a readout in time or bars and beats, and a scrubbable timeline with a draggable loop. The app owns the clock.",
    file: "components/ui/transport-bar.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["transport bar", "transport controls", "media controls", "daw transport", "timeline scrubber", "loop range", "record button"],
  },
  summary: "Play, stop, record, loop, and skip, with a timeline you can scrub.",
  seo: {
    title: "Transport Bar",
    description:
      "Animated React transport bar: play, stop, record, loop and skip, time or bars and beats, a scrubbable timeline with a loop range, and agent actions.",
  },
  about: {
    overview:
      "Transport Bar is the strip of controls at the top of a recorder or sequencer. Play turns into pause point for point. Stop returns to the top, or to the loop start while looping, and the skip buttons step to the bar lines. The readout shows minutes and seconds or bars, beats and sixteenths, and a press switches between them. The timeline below can be scrubbed, and with a loop its two ends can be dragged on the beat grid. Your app keeps the clock: the bar reports what a person or agent asked for, and shows the position you pass back.",
    useWhen: [
      "Audio and music apps: recorders, sequencers, loopers, and editors.",
      "Any timeline that plays, such as an animation or a replay, where people scrub and loop a part.",
    ],
    accessibility:
      "Each control is a named button, and record and loop say whether they are on. The timeline is a slider whose spoken value gives the position in the readout's format and the length, and adds recording while a take is running. Arrow keys move by a beat, or a second in time format, Page Up and Page Down skip a bar, Home and End go to the ends, and Space plays or pauses. The loop ends are sliders of their own. Recording shows a filled record button, a REC tag in the readout, and a hatched band on the timeline, so it never relies on colour alone. Under reduced motion the play icon switches at once and the REC dot stops pulsing.",
    faq: [
      {
        question: "Why doesn't the playhead move on its own?",
        answer:
          "The app owns the clock, so audio and the screen never disagree. Pass position from your audio engine and the bar follows it; when someone presses play or scrubs, the bar calls back and your clock does the rest.",
      },
      {
        question: "Can an agent record?",
        answer:
          "Only if the app sets allowAgentRecording. Without it, an agent's request to start recording is refused with a reason, and the snapshot shows agentCanRecord as false. An agent can always end a recording, and can play, pause, stop, seek, skip, and set the loop.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-23" },
  picker: [
    {
      ask: "play, stop, record and loop controls with a timeline for audio or animation",
      install: ["transport-bar"],
      avoid: "Use `slider` for a plain scrub bar with no transport.",
    },
  ],
});
