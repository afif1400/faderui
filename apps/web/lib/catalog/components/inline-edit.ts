import { defineCatalogItem } from "@/lib/catalog/types";

export const inlineEditMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "inline-edit",
    name: "Inline Edit",
    description:
      "Click-to-edit heading or field that morphs into an input with Enter commit, instant Escape cancel, opt-in confirm/dismiss sounds, and UI SDK agent actions.",
    file: "components/ui/inline-edit.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: [
      "inline edit",
      "click to edit",
      "editable heading",
      "editable text",
      "rename field",
    ],
  },
  summary: "Click-to-edit heading or field with Enter commit, Esc cancel, and audio cues.",
  seo: {
    title: "Inline Edit",
    description:
      "Animated React Inline Edit built on @ui-sdk/core and Motion with click-to-edit morph, Enter commit, Escape cancel, opt-in sounds, and agent actions.",
  },
  about: {
    overview:
      "Turns any heading or short text field into a live input on click, commits on Enter or Save, reverts immediately on Escape or Cancel, and registers with @ui-sdk/core so agents can edit, commit, or cancel programmatically.",
    useWhen: [
      "Renaming projects, documents, issue titles, or metadata fields in place without opening a separate modal.",
      "Exposing programmatic edit, setDraft, commit, cancel, and setValue actions through createAgent().",
    ],
    accessibility:
      "Renders a semantic display button that hands focus into a labelled text input on activation and returns focus cleanly to the button after Enter or Escape, with localized labels via useMessages and reduced-motion support.",
    faq: [
      {
        question: "What happens when the user presses Escape while editing?",
        answer:
          "Escape immediately discards the draft, closes the input, restores focus to the display button, fires onCancel, and plays the opt-in dismiss sound without committing on blur.",
      },
      {
        question: "Can empty values be disallowed?",
        answer:
          "Yes. allowEmpty defaults to false, so submitting blank text reverts to the last committed value (and refuses empty agent setValue or commit calls).",
      },
    ],
  },
  picker: [
    {
      ask: "inline edit, click-to-edit heading or title, rename text in place",
      install: ["inline-edit"],
      avoid: "Avoid bare `input` when a heading or label should read like static text until clicked.",
    },
  ],
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-22" },
});
