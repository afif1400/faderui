import { defineCatalogItem } from "@/lib/catalog/types";

export const datePickerMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "date-picker",
    name: "Date Picker",
    description:
      "Date picker combining locale-aware text input, trigger, and popup calendar with single and range modes, presets, popup motion, and opt-in sound.",
    file: "components/ui/date-picker.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["date picker", "date range picker", "calendar popup", "ui sdk date picker"],
  },
  summary: "Locale-aware date input paired with an animated popup calendar.",
  seo: {
    title: "Date Picker",
    description:
      "Animated React Date Picker built on @ui-sdk/react with single and range selection, presets, popup spring motion, layer coordination, and form support.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/date-picker with Fader UI Calendar parts, popup spring motion, and useLayerBridge. Visitors can type dates directly or pick single dates, ranges, and presets from the anchored calendar dialog.",
    useWhen: [
      "Form fields where users may either type a known date or browse a calendar popup.",
      "Single-date or check-in/check-out range pickers needing presets, min/max bounds, and ISO form submission.",
    ],
    accessibility:
      "Implements the WAI-ARIA date picker dialog pattern with format hints, Alt+ArrowDown opening, automatic focus transfer into the calendar grid, instant Escape dismissal, and localized labels via useMessages.",
    faq: [
      {
        question: "How do I build a range date picker with presets?",
        answer:
          "Set mode='range' on DatePicker, render a start DatePickerInput and a second DatePickerInput with end, and include DatePickerPreset buttons inside DatePickerContent.",
      },
      {
        question: "Does DatePicker work inside dialogs and drawers?",
        answer:
          "Yes. DatePicker portals its popup cleanly into the top layer and coordinates Escape and outside presses through useLayerBridge.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A date or date-range picker with a popup calendar",
      install: ["date-picker"],
      avoid: "Use `date-input` for keyboard-only segmented entry and `calendar` for an inline always-visible calendar.",
    },
  ],
});
