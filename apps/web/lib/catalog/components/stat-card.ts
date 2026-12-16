import { defineCatalogItem } from "@/lib/catalog/types";

export const statCardMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "stat-card",
    name: "Stat Card",
    description:
      "KPI tile with a label, digits that roll to each new value, a change figure with direction and tone, an optional inline SVG trend line, and a value agents can read.",
    file: "components/ui/stat-card.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["kpi card", "stat tile", "metric card", "sparkline", "dashboard card"],
  },
  summary: "KPI tile with rolling digits, a change figure, and an optional trend line.",
  seo: {
    title: "Stat Card",
    description:
      "Animated React KPI card: rolling digits, a change figure with direction and tone, an inline SVG sparkline with no chart library, and agent-readable values.",
  },
  about: {
    overview:
      "Stat Card shows one key figure and how it moved. When the value changes, its digits roll, a single arrow turns between up, flat, and down, and the last point of the trend line rides to its new height on a spring. The line is plain inline SVG with a smooth curve that never goes past the data, so no chart library is needed.",
    useWhen: [
      "Dashboards, account pages, and reports that open with a row of key figures.",
      "Live numbers where a person should see both the new value and which way it moved.",
    ],
    accessibility:
      "Each card is a group named by its label. The value is read as plain text rather than digit by digit, and the change is read in words, such as Up 12.4%, so direction never depends on colour or on the arrow. The trend line is decorative and hidden. Under reduced motion new values appear at once.",
    faq: [
      {
        question: "How do I show that going down is good?",
        answer:
          "Pass tone. The direction always follows the sign of change, and tone sets the colour, so a falling churn rate can be down and positive.",
      },
      {
        question: "What does an agent read?",
        answer:
          "The card's own entry holds its label, the raw value, the formatted text, the change, its direction, and its tone. There is nothing to operate, so it lists no actions.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a KPI or metric tile with a change figure and sparkline",
      install: ["stat-card"],
      avoid: "Avoid `meter` for a headline number; it shows a value inside a range.",
    },
  ],
});
