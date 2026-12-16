import { defineCatalogItem } from "@/lib/catalog/types";

export const alertMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "alert",
    name: "Alert",
    description:
      "Inline callout with info, success, warning and destructive tones, an icon that draws itself stroke by stroke, optional actions, and a dismiss that folds it out of the layout. Agents can read and dismiss it.",
    file: "components/ui/alert.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["alert", "callout", "inline message", "banner", "warning message", "dismissible alert"],
  },
  summary: "Inline callout in four tones with a self-drawing icon and a folding dismiss.",
  seo: {
    title: "Alert",
    description:
      "Animated React Alert in four tones with a self-drawing icon, actions, a dismiss that folds out of the layout, the right live region, and agent actions.",
  },
  about: {
    overview:
      "A UI SDK primitive holds the tone and the open state. The icon is drawn stroke by stroke and redraws when the tone changes in place, for example from a failed payment to a received one. On dismiss the surface folds its height and takes back the gap a column layout kept for it, so what is below moves up once, with no jump at the end.",
    useWhen: [
      "A message that belongs to the page or form it sits in, such as a failed payment or a full quota.",
      "Status that changes in place, from a warning to a success.",
      "Messages an assistant should be able to read and clear.",
    ],
    accessibility:
      "Warning and destructive use role alert, which interrupts a screen reader; info and success use role status, which waits. The live region stays on the page while the alert is closed, so a reopened message is announced. The tone is also given as hidden text, not by color alone. When a focused dismiss button leaves, focus stays at its place on the page. Reduced motion keeps only the fade.",
    faq: [
      {
        question: "When should I use Toast or Alert Dialog instead?",
        answer:
          "Use Toast for a short message that floats and leaves by itself, and Alert Dialog when a person has to answer before going on. Alert stays in the page next to what it is about.",
      },
      {
        question: "Can an agent dismiss every alert?",
        answer:
          "Only one with dismissible set. Any other is there for the agent to read, with no dismiss among its actions, and your onOpenChange can cancel a dismissal too.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "an inline message about a problem, a warning or good news",
      install: ["alert"],
      avoid: "Avoid `toast` for a message that must stay on the page, and `alert-dialog` unless you are asking for confirmation.",
    },
  ],
});
