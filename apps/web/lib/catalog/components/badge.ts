import { defineCatalogItem } from "@/lib/catalog/types";

export const badgeMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "badge",
    name: "Badge",
    description:
      "Small pill label in five tones and three variants, with an optional dot, a count whose digits roll, and a remove button that closes the gap as the badge leaves. Agents can read it and remove it.",
    file: "components/ui/badge.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["badge", "tag", "chip", "pill label", "count badge", "removable tag"],
  },
  summary: "Pill label with tones, a rolling count, and a remove that closes its gap.",
  seo: {
    title: "Badge",
    description:
      "Animated React Badge with five tones, soft, solid and outline variants, a dot, a rolling count, a remove button that closes its gap, and agent actions.",
  },
  about: {
    overview:
      "Each badge is a UI SDK primitive, so an agent sees its label, tone and count as one entry instead of loose text. A count change rolls digit by digit while the pill grows on a spring, and a tone change fades the colors in place. A removed badge shrinks to nothing together with the gap beside it, so its neighbours slide once and stop.",
    useWhen: [
      "Status, version and category labels beside a title or in a table row.",
      "Unread or item counts that change while someone is looking.",
      "Active filters or tags a person or an assistant can take off one at a time.",
    ],
    accessibility:
      "A badge is plain text to a screen reader, with its count read as one number. The remove button is named Remove plus the label, has a 24 px press area, and hands focus to the next badge's button when it leaves. Text colors lean toward the page's text color to keep contrast on a tint. Reduced motion swaps numbers at once and fades a removed badge.",
    faq: [
      {
        question: "How do I animate a badge out of a list?",
        answer:
          "Drop it from your list in onRemoved, which fires once the badge has left. Use onRemove to react at once, or to keep the badge with details.cancel().",
      },
      {
        question: "Should I use Badge or Status Dot?",
        answer:
          "Use Status Dot for live presence with a pulse, such as online or syncing. Use Badge for labels, counts and tags.",
      },
      {
        question: "What happens above the largest count?",
        answer: "Set max, which is 99 by default. Anything above shows as 99+, while an agent still reads the real number.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a small label, tag or count, with optional remove",
      install: ["badge"],
      avoid: "Avoid `status-dot` for labels and counts; it is for live presence.",
    },
  ],
});
