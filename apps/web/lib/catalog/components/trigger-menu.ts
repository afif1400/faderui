import { defineCatalogItem } from "@/lib/catalog/types";

export const triggerMenuMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "trigger-menu",
    name: "Trigger Menu",
    description:
      "Caret-anchored suggestion popup built on UI SDK that opens when typing triggers like @, /, or # with Fader UI popup motion.",
    file: "components/ui/trigger-menu.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "trigger menu",
      "mention menu",
      "slash command",
      "autocomplete popup",
      "caret popover",
    ],
  },
  summary:
    "Caret-anchored suggestion popup triggered by @, /, or # inside text fields.",
  seo: {
    title: "Trigger Menu",
    description:
      "Accessible React TriggerMenu built on @ui-sdk/react with caret-anchored popup motion, multi-trigger filtering, async loaders, and agent operability.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/trigger-menu with Fader UI's shared popup motion, staggered item rows, and overlay layer bridge. Works with TriggerMenuInput, TokenInput, or any custom editor through textFieldAdapter.",
    useWhen: [
      "Inline @mentions, #channel links, and /command palettes inside text areas or prompt composers.",
      "Multi-step slash commands with inline ghost-text argument hints and async suggestion loaders.",
    ],
    accessibility:
      "Keeps focus inside the text field while Arrow keys move the highlight via aria-activedescendant, announces counts and loading state through TriggerMenuStatus, and respects Escape, Ctrl+Space reopen, and reduced motion.",
    faq: [
      {
        question: "Can TriggerMenu work inside a single-line input?",
        answer:
          "Yes. Pass render={<input />} to TriggerMenuInput; it switches automatically to the combobox role with aria-expanded.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
