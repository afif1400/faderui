import { defineCatalogItem } from "@/lib/catalog/types";

export const calendarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "calendar",
    name: "Calendar",
    description:
      "Accessible single, range, and multi-date calendar grid with month/year navigation, unavailable matchers, keyboard grid movement, and opt-in sound.",
    file: "components/ui/calendar.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["calendar", "date grid", "range calendar", "multi-date calendar", "ui sdk calendar"],
  },
  summary: "Single, range, and multi-date calendar grid with month/year controls.",
  seo: {
    title: "Calendar",
    description:
      "Accessible React Calendar built on @ui-sdk/react supporting single, range, and multiple selection, month/year selects, and keyboard grid navigation.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/calendar with ISO date strings, single/range/multiple selection modes, unavailable date matchers, native month/year jump selects, and opt-in mechanical tick feedback.",
    useWhen: [
      "Inline booking calendars, schedule pickers, or date range dashboards where the month grid stays visible.",
      "Flows needing disabled weekends, min/max bounds, or multi-month side-by-side selection.",
    ],
    accessibility:
      "Implements the WAI-ARIA date grid pattern with a single roving tab stop, Arrow/Home/End/PageUp/PageDown keyboard movement, live month heading updates, focusable unavailable days, and localized labels via useMessages.",
    faq: [
      {
        question: "Does Calendar require a date library like date-fns or Day.js?",
        answer:
          "No. Calendar uses plain Gregorian ISO strings such as '2026-10-16' and formats localized month and weekday names with Intl.",
      },
      {
        question: "How do I block weekends or booked dates?",
        answer:
          "Pass unavailable={[{ weekday: [0, 6] }, { from: '2026-10-20', to: '2026-10-22' }]}. Unavailable dates stay focusable with aria-disabled so keyboard users can discover them.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
