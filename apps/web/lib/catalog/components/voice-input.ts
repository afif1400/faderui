import { defineCatalogItem } from "@/lib/catalog/types";

export const voiceInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "voice-input",
    name: "Voice Input",
    description:
      "Microphone button for dictating into a chat, with a live level trace and timer, press-to-talk and toggle modes, cancel, clear blocked and missing states, and a transcript your app supplies.",
    file: "components/ui/voice-input.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["voice input", "dictation button", "speech to text", "microphone button", "push to talk"],
  },
  summary: "A mic button with a live level trace that hands audio to your app for text.",
  seo: {
    title: "Voice Input",
    description:
      "React voice input button: microphone permission states, live level trace, press-to-talk and toggle modes, cancel, and a transcript from your own speech service.",
  },
  about: {
    overview:
      "Voice Input is the microphone button beside a prompt. Press it and it asks the browser for the mic, then shows a level trace that scrolls as the person speaks, with a timer and a cancel button. Press again, or let go in hold mode, and the recording goes to your onTranscribe function; the text it returns comes back through onTranscript. It bundles no speech service, so you choose where the audio goes. A blocked or missing microphone gets its own state with words that say what to do next, and every audio track is turned off when listening stops, is cancelled, or the button leaves the page.",
    useWhen: [
      "A chat or coding agent prompt where people would rather say a long request than type it.",
      "Press-to-talk controls on touch screens, where holding a button feels natural.",
    ],
    accessibility:
      "The control is a group named Voice input. The mic button's name says what a press does now, such as Dictate, Stop and transcribe, or Mic blocked, and blocked or missing states add a hint that says how to fix them. A polite status reads Listening, Transcribing and the result. Escape cancels. In hold mode Space and Enter work as a held key, and a screen reader's click, which cannot hold, toggles instead. The level trace is decoration and is hidden from assistive technology.",
    faq: [
      {
        question: "Can an agent turn the microphone on?",
        answer:
          "No. An agent reads the status and mode from the component's own entry and may stop or cancel, but there is no action that starts listening. Only a person's press turns the mic on.",
      },
      {
        question: "How do I connect a speech service?",
        answer:
          "Pass onTranscribe. It gets the recorded audio as a Blob, how long the person spoke, and an AbortSignal that fires if they cancel. Return the text, or throw to show that it failed. For services that transcribe as audio streams in, onStream hands you the live MediaStream when listening starts.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a microphone button that records speech for dictation or a voice prompt",
      install: ["voice-input"],
      avoid: "Use `audio-meter` when you only show a level and record nothing.",
    },
  ],
});
