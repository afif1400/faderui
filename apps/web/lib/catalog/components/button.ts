import { defineCatalogItem } from "@/lib/catalog/types";

export const buttonMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "button",
    name: "Button",
    description: "Animated, agent-operable button built on UI SDK with built-in async pending state, tactile press motion, and optional click sound.",
    file: "components/ui/button.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["action button", "async button", "pending button", "ui sdk button"],
  },
  summary: "Animated button with automatic async pending state and tactile press.",
  seo: {
    title: "Button",
    description: "Animated, agent-operable React Button built on @ui-sdk/react with async pending prevention, press spring, and optional Web Audio click.",
  },
  about: {
    overview: "Wraps @ui-sdk/react/button with Fader UI's press spring and semantic variants. Returning a Promise from onClick automatically locks re-entry, shows a spinner, and announces loading to screen readers.",
    useWhen: [
      "Primary, secondary, outline, ghost, or destructive actions across forms and toolbars.",
      "Async submit buttons that must prevent duplicate submissions while waiting for a Promise.",
    ],
    accessibility: "Renders a native button with visible focus rings, screen-reader pending announcements, keyboard Enter and Space activation, and full UI SDK agent operability.",
    faq: [
      {
        question: "How does the pending state work?",
        answer: "Return a Promise from onClick. UI SDK holds focus on the button, marks data-pending, and blocks duplicate clicks until the Promise settles.",
      },
      {
        question: "Are button sounds enabled by default?",
        answer: "No. Pass sound to opt into the synthesized click preset, or silence sounds globally with SoundProvider.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A button with press motion and async loading state",
      install: ["button"],
      avoid: "Use `copy-button` for clipboard copy and `like-button` for stateful favorites.",
    },
  ],
});
