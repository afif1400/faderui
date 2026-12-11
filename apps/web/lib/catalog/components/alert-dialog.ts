import { defineCatalogItem } from "@/lib/catalog/types";

export const alertDialogMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "alert-dialog",
    name: "Alert Dialog",
    description:
      "Animated confirmation dialog built on UI SDK that stays modal, ignores outside clicks, and supports async confirm actions.",
    file: "components/ui/alert-dialog.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["alert dialog", "confirm dialog", "destructive modal", "ui sdk alert dialog"],
  },
  summary: "Modal confirmation dialog with spring rise and instant Escape.",
  seo: {
    title: "Alert Dialog",
    description:
      "Animated React Alert Dialog built on @ui-sdk/react with alertdialog semantics, destructive confirmation buttons, async action support, and instant Escape.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/alert-dialog with Fader UI's popup spring and backdrop tokens. Unlike a standard dialog, clicking outside leaves it open until the user chooses an answer or presses Escape.",
    useWhen: [
      "Destructive or irreversible actions such as deleting a workspace, revoking an API key, or discarding unsaved edits.",
      "Programmatic confirmation prompts using createConfirm or confirm from event handlers.",
    ],
    accessibility:
      "Uses role='alertdialog', traps modal focus, links AlertDialogTitle and AlertDialogDescription via ARIA attributes, announces slow async actions, restores focus on close, and strips movement under reduced motion.",
    faq: [
      {
        question: "How is Alert Dialog different from Dialog?",
        answer:
          "Alert Dialog is always modal, ignores outside clicks so users cannot accidentally dismiss it, and exposes role='alertdialog' plus createConfirm for awaiting a yes/no answer.",
      },
      {
        question: "Can a confirm button run an async request before closing?",
        answer:
          "Yes. Pass an async function to AlertDialogClose's action prop to keep the dialog open with pending state until the promise resolves.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A confirmation dialog for destructive or irreversible actions",
      install: ["alert-dialog"],
      avoid: "Use `dialog` for general modals and `hold-to-confirm` for inline hold confirmations.",
    },
  ],
});
