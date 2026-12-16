import { defineCatalogItem } from "@/lib/catalog/types";

export const dialogMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "dialog",
    name: "Dialog",
    description: "Animated modal dialog built on UI SDK with spring rise, backdrop fade, instant Escape dismissal, and focus restoration.",
    file: "components/ui/dialog.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["modal", "modal dialog", "popup dialog", "ui sdk dialog"],
  },
  summary: "Modal dialog with spring entrance, backdrop fade, and instant Escape.",
  seo: {
    title: "Dialog",
    description: "Animated React Dialog built on @ui-sdk/react with focus management, spring rise, blur clear, and instant keyboard dismissal.",
  },
  about: {
    overview: "Composes @ui-sdk/react/dialog with Fader UI's popup spring and backdrop tokens. Pointer opens animate cleanly with mid-exit reopen protection, while Escape and keyboard opens stay instant. A dialog shown as a sheet slides up on every open, and Escape still closes it at once.",
    useWhen: [
      "Focused secondary tasks such as sharing a link, editing settings, or filling a compact form.",
      "Modal workflows that require focus trapping, backdrop dismissal, and clean focus return.",
    ],
    accessibility: "Manages modal focus, links DialogTitle and DialogDescription via ARIA attributes, closes on Escape, restores focus to the trigger, and strips movement under reduced motion.",
    faq: [
      {
        question: "Why does Escape close without waiting for an exit animation?",
        answer: "Keyboard users dismiss dialogs rapidly, so usePanelMotion marks keyboard transitions instant while pointer opens and closes animate smoothly.",
      },
      {
        question: "Can I open a dialog imperatively from code?",
        answer: "Yes. Exported createDialogController lets you open a dialog with a typed payload and await its return value.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "A modal dialog for focused tasks or forms",
      install: ["dialog"],
      avoid: "Use `toast` for non-blocking status notifications.",
    },
  ],
});
