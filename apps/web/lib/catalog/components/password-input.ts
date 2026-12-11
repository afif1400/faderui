import { defineCatalogItem } from "@/lib/catalog/types";

export const passwordInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "password-input",
    name: "Password Input",
    description:
      "Native password field built on UI SDK with caret-preserving visibility toggle, Caps Lock state, and automatic hide on submit.",
    file: "components/ui/password-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "password input",
      "password visibility",
      "caps lock",
      "secret input",
      "auth form",
    ],
  },
  summary:
    "Password field with caret-preserving visibility toggle and Caps Lock state.",
  seo: {
    title: "Password Input",
    description:
      "Accessible React PasswordInput built on @ui-sdk/react with visibility toggle, Caps Lock detection, auto-hide on submit, and agent operability.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/password-input with Fader UI tokens and opt-in tactile audio feedback. Keeps the caret and text selection intact when toggling visibility and hides the secret automatically on form submit, reset, or page hide.",
    useWhen: [
      "Sign-in, sign-up, and password reset forms.",
      "Sensitive API keys or recovery passphrases that users may need to reveal briefly.",
    ],
    accessibility:
      "Keeps a native password input wired to Field labels and exposes PasswordInputToggle as a toggle button with aria-pressed, aria-controls, and localized labels through useMessages.",
    faq: [
      {
        question: "Why does the toggle keep its accessible name when visible?",
        answer:
          "Following the WAI-ARIA toggle button pattern, keeping a stable name like 'Show password' while toggling aria-pressed prevents screen readers from announcing contradictory state.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
