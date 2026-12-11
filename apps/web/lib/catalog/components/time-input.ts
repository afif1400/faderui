import { defineCatalogItem } from "@/lib/catalog/types";

export const timeInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "time-input",
    name: "Time Input",
    description:
      "Segmented accessible time input with hour, minute, second, and AM/PM spinbutton segments, 12h/24h clocks, and keyboard stepping.",
    file: "components/ui/time-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["time input", "segmented time", "12h 24h clock", "ui sdk time input"],
  },
  summary: "Segmented 12h/24h time input with keyboard spinbutton stepping.",
  seo: {
    title: "Time Input",
    description:
      "Accessible React Time Input built on @ui-sdk/react with hour, minute, second, and dayPeriod spinbutton segments and 12h/24h support.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/time-input with segmented spinbuttons for hours, minutes, optional seconds, and locale-aware 12-hour or 24-hour clocks. Always submits normalized 24-hour strings like '14:30'.",
    useWhen: [
      "Scheduling meetings, opening hours, reminders, or alarm times inside forms.",
      "Time fields needing keyboard stepping, AM/PM quick toggles, and min/max validation.",
    ],
    accessibility:
      "Exposes a labelled group with spinbutton inputs for each time unit, supporting digit entry, ArrowUp/Down wrapping, PageUp/Down 15-minute jumps, A/P dayPeriod switching, and localized labels via useMessages.",
    faq: [
      {
        question: "How do I switch between 12-hour and 24-hour clocks?",
        answer:
          "Pass hourCycle={12} or hourCycle={24} on TimeInput. Omit hourCycle to follow the active locale automatically.",
      },
      {
        question: "What format does TimeInput submit in forms?",
        answer:
          "Regardless of whether 12-hour or 24-hour display is active, TimeInput submits 24-hour strings like '18:45' or '18:45:30' when granularity='second'.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
