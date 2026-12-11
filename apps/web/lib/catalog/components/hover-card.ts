import { defineCatalogItem } from "@/lib/catalog/types";

export const hoverCardMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "hover-card",
    name: "Hover Card",
    description:
      "Animated link preview card built on UI SDK that opens on pointer hover or keyboard focus while preserving normal link navigation.",
    file: "components/ui/hover-card.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["hover card", "link preview", "profile card", "ui sdk hover card"],
  },
  summary: "Link preview card opening on hover or focus with popup spring.",
  seo: {
    title: "Hover Card",
    description:
      "Animated React Hover Card built on @ui-sdk/react with configurable open and close delays, directional arrow, popup spring motion, and keyboard focus support.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/hover-card with Fader UI's popup motion and layer bridge. Shows rich contextual previews when users pause over a link while keeping clicks and taps as ordinary navigation.",
    useWhen: [
      "Previewing a person's profile, repository summary, or document card on an inline link.",
      "Progressive disclosure where every detail is also available on the destination page.",
    ],
    accessibility:
      "Keeps HoverCardTrigger as a standard anchor link, opens after delay on hover or keyboard focus, lets Tab enter links inside an open card, closes on Escape, and respects reduced motion.",
    faq: [
      {
        question: "When should I use Hover Card versus Popover or Tooltip?",
        answer:
          "Use Hover Card for supplemental previews on links, Tooltip for short plain-text hints on controls, and Popover for interactive content opened by pressing a button.",
      },
      {
        question: "Can a feed share a single Hover Card across many links?",
        answer:
          "Yes. Exported createHoverCardController lets multiple HoverCardTrigger links pass typed payloads into one shared HoverCardContent.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
