import { defineCatalogItem } from "@/lib/catalog/types";

export const holdToConfirmMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "hold-to-confirm",
    name: "Hold to Confirm",
    description:
      "Press-and-hold confirmation button with smooth progress fill, cancel-on-release, keyboard hold support, optional sound, and UI SDK agent actions.",
    file: "components/micro/hold-to-confirm.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["hold to confirm", "destructive button", "press and hold", "micro interaction"],
  },
  summary: "Press-and-hold confirmation button with progress fill and cancel on release.",
  seo: {
    title: "Hold to Confirm",
    description:
      "Animated React HoldToConfirm micro-interaction with smooth scaleX progress fill, keyboard hold, optional Web Audio cues, and UI SDK agent actions.",
  },
  about: {
    overview:
      "Built on a focused UI SDK custom primitive that tracks hold timing, async pending work, and reset timers while animating a GPU-composited scaleX progress fill.",
    useWhen: [
      "Destructive actions such as deleting records, revoking tokens, or resetting workspaces.",
      "High-stakes confirmations where an accidental single click would be costly.",
    ],
    accessibility:
      "Supports pointer press-and-hold as well as holding Space or Enter on keyboard, announces holding and confirmed states through an aria-live polite region, and exposes confirm and cancel actions to UI SDK agents.",
    faq: [
      {
        question: "Does HoldToConfirm work with asynchronous onConfirm handlers?",
        answer:
          "Yes. Returning a Promise from onConfirm puts the button into a non-reentrant pending state with a spinner until the request settles.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "An inline press-and-hold confirmation button with progress fill",
      install: ["hold-to-confirm"],
      avoid: "Use `alert-dialog` when the user needs to read a detailed warning before confirming.",
    },
  ],
});
