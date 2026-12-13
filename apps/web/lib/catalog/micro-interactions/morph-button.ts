import { defineCatalogItem } from "@/lib/catalog/types";

export const morphButtonMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "morph-button",
    name: "Morph Button",
    description:
      "Status button that springs its width and icon from idle to loading to success or error, announces each state, plays opt-in confirm and error sounds, and exposes UI SDK agent actions.",
    file: "components/micro/morph-button.tsx",
    badge: "new",
    launchedAt: "2026-12-13",
    keywords: ["morph button", "loading button", "submit button states", "success error button", "micro interaction"],
  },
  summary: "Button that morphs from idle to loading to success or error on a spring.",
  seo: {
    title: "Morph Button",
    description:
      "Animated React MorphButton micro-interaction with spring width and icon morphs, loading, success, and error states, live announcements, sounds, and agent actions.",
  },
  about: {
    overview:
      "A focused UI SDK primitive runs the async action once, holds a non-reentrant loading state, settles on success or error, and returns to idle on a timer, while a Motion spring morphs the button's real width between a pill and a circle, so anything beside it moves with it.",
    useWhen: [
      "Save, publish, deploy, and submit actions whose outcome should show in place.",
      "Forms where a separate toast for every result would be noise.",
    ],
    accessibility:
      "Stays one focusable button through every state: it never uses native disabled, so focus never drops to the page. Loading sets aria-busy and aria-disabled, the name follows the visible state, and a polite live region outside the button announces loading, success, and error.",
    faq: [
      {
        question: "What happens when onAction rejects?",
        answer:
          "The button shows the error state with the error sound (when sound is on), announces it, and returns to idle after errorResetMs. An agent's run step fails with the same error.",
      },
      {
        question: "Can a second press start another run while loading?",
        answer: "No. Presses and agent runs are refused while the action is running; an agent gets a clear error.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-13", updatedAt: "2026-12-13" },
  picker: [
    {
      ask: "A submit or save button that morphs through loading, success, and error states",
      install: ["morph-button"],
      avoid: "Use `button` for a plain action and `hold-to-confirm` for destructive confirmations.",
    },
  ],
});
