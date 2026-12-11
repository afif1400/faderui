import { defineCatalogItem } from "@/lib/catalog/types";

export const fileInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "file-input",
    name: "File Input",
    description:
      "Accessible file dropzone, trigger button, and keyboard-navigable file list built on UI SDK with size formatting, rejection feedback, and opt-in sound.",
    file: "components/ui/file-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["file input", "file upload", "dropzone", "drag and drop files", "ui sdk file input"],
  },
  summary: "Accessible file dropzone and list with validation feedback and sound.",
  seo: {
    title: "File Input",
    description:
      "Accessible React File Input built on @ui-sdk/react with drag-and-drop, clipboard paste, validation, size formatting, and opt-in sound.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/file-input with a styled drag-and-drop surface, tactile trigger button, formatted file list rows, localized rejection alerts, and opt-in Web Audio cues for drops, removals, and rejections.",
    useWhen: [
      "Uploading documents, images, or attachments inside forms with type, count, and size limits.",
      "Supporting drag-and-drop, clipboard paste, and keyboard file selection from one accessible primitive.",
    ],
    accessibility:
      "Pairs the dropzone with a keyboard-focusable trigger button, announces additions, removals, and rejections politely via a live region, and provides single-tab-stop arrow navigation with Backspace/Delete removal in the file list.",
    faq: [
      {
        question: "How do I show why a file was rejected?",
        answer:
          "Store the array passed to onReject in state and render FileInputRejections to display localized messages for type, size, count, or custom validator failures.",
      },
      {
        question: "Does FileInput submit with native HTML forms?",
        answer:
          "Yes. Pass a name prop on FileInput to keep a hidden native file input synced for multipart/form-data submissions and form resets.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
