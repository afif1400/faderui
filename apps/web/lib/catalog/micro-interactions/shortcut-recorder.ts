import { defineCatalogItem } from "@/lib/catalog/types";

export const shortcutRecorderMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "shortcut-recorder",
    name: "Shortcut Recorder",
    description:
      "Key-chord capture field with animated monochrome keycaps, a clear button, a conflict state, keyboard-safe recording that Tab always leaves, opt-in sound, and UI SDK agent actions.",
    file: "components/micro/shortcut-recorder.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: ["shortcut recorder", "hotkey input", "keyboard shortcut picker", "key binding", "micro interaction"],
  },
  summary: "Key-chord capture field with animated keycaps and a conflict state.",
  seo: {
    title: "Shortcut Recorder",
    description:
      "Animated React ShortcutRecorder micro-interaction to capture key chords with spring keycaps, conflict detection, Escape to cancel, Tab to leave, and agent actions.",
  },
  about: {
    overview:
      "A focused UI SDK primitive records modifiers and one key while the field listens, checks every chord against one rule set (a key plus Ctrl, Alt or Meta, or a function key on its own, and not one already in use), and shares that rule set with agent actions.",
    useWhen: [
      "Settings screens where people rebind keyboard shortcuts.",
      "Command palettes and editors that let people choose their own hotkeys.",
    ],
    accessibility:
      "Recording starts only on a press of the field. While it listens, Escape cancels and Tab or Shift+Tab end recording and move focus as usual, so the field never traps the keyboard; the visible hint says so. Every other key is captured by the field while it listens, so a shortcut the page already uses is recorded and not run. The clear button stays focusable when there is nothing to clear and hands focus back to the field after clearing. Saved chords, clears, and conflicts are announced in a polite live region.",
    faq: [
      {
        question: "How do I mark shortcuts the app already uses?",
        answer:
          'Pass conflicts as text chords, such as ["Meta+K", "Control+P"]. Recording one shows the conflict state, and an agent setValue with one fails with a clear error.',
      },
      {
        question: "Which keys show on the keycaps?",
        answer:
          "Modifiers and named keys come from the labels prop, so they can be localized; letters and digits come from the physical key, so Alt symbols on macOS never replace them.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "A field that records a keyboard shortcut or hotkey chord",
      install: ["shortcut-recorder"],
      avoid: "Use `input` for free text and `command` for running commands by keyboard.",
    },
  ],
});
