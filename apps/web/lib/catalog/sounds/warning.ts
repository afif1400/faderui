import { defineCatalogItem } from "@/lib/catalog/types";

export const warningSoundMeta = defineCatalogItem({
  category: "sounds",
  entry: {
    slug: "warning",
    name: "Warning",
    description: "Calm mid-register two-tone alert cue for caution banners and unsaved prompts.",
    file: "lib/sounds/warning.ts",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["warning sound", "caution alert", "amber toast audio", "web audio warning"],
  },
  summary: "Calm mid-register two-tone cue for cautions and unsaved prompts.",
  seo: {
    title: "Warning Sound",
    description: "Zero-dependency Web Audio warning cue for React caution banners, unsaved changes, and rate-limit notices.",
  },
  about: {
    overview: "Plays two soft low-pass filtered triangle pulses stepping down a minor third in the mid register, alerting the user without the harshness of an alarm.",
    useWhen: [
      "Unsaved-changes dialogs, quota warnings, and non-blocking caution toasts.",
      "Distinguishing recoverable warnings from hard errorSound failures.",
    ],
    accessibility: "Always pair warning audio with visible warning text and an appropriate ARIA role such as status or alert.",
    faq: [
      {
        question: "How does warningSound differ from errorSound?",
        answer: "warningSound sits higher in the mid register with a gentler interval so cautions read distinctly from low-pitched error refusals.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
