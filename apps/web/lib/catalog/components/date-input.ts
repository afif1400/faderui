import { defineCatalogItem } from "@/lib/catalog/types";

export const dateInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "date-input",
    name: "Date Input",
    description:
      "Segmented accessible date input with locale-ordered spinbutton segments, keyboard stepping, validation states, and optional time granularity.",
    file: "components/ui/date-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["date input", "segmented date", "spinbutton date", "ui sdk date input"],
  },
  summary: "Segmented locale-ordered date input with keyboard spinbutton stepping.",
  seo: {
    title: "Date Input",
    description:
      "Accessible React Date Input built on @ui-sdk/react with month/day/year spinbutton segments, keyboard stepping, min/max validation, and locale ordering.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/date-input with automatic locale segment ordering, ISO string submission, min/max and unavailable date validation styling, and optional time granularity down to seconds.",
    useWhen: [
      "Dates people know by heart such as birthdays, invoice dates, or travel schedules where typing is faster than browsing a calendar.",
      "Forms requiring strict ISO date submission with accessible per-segment spinbutton controls.",
    ],
    accessibility:
      "Exposes a labelled group containing native input spinbuttons for each unit, supporting 0-9 auto-advance typing, ArrowUp/Down stepping, PageUp/Down larger jumps, Home/End bounds, and localized labels via useMessages.",
    faq: [
      {
        question: "What value format does DateInput emit?",
        answer:
          "DateInput emits plain ISO date strings such as '2026-10-16' (or '2026-10-16T14:30' when granularity includes time) once every segment is filled, and null when empty or incomplete.",
      },
      {
        question: "Does DateInput adapt segment order for different locales?",
        answer:
          "Yes. Pass locale (or wrap in LocaleProvider) to render month/day/year in en-US, day.month.year in de-DE, or year/month/day in ja-JP while keeping ISO form values.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
