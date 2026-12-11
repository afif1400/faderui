import { defineCatalogItem } from "@/lib/catalog/types";

export const numberInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "number-input",
    name: "Number Input",
    description:
      "Locale-aware numeric input built on UI SDK with Intl formatting, hold-to-repeat step buttons, pointer scrub area, and plain form submission.",
    file: "components/ui/number-input.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "number input",
      "stepper",
      "spinbutton",
      "scrub area",
      "currency input",
    ],
  },
  summary:
    "Locale-aware numeric input with hold-to-repeat steppers and label scrubbing.",
  seo: {
    title: "Number Input",
    description:
      "Accessible React NumberInput built on @ui-sdk/react with Intl formatting, hold-to-repeat step buttons, pointer scrub area, and agent operability.",
  },
  about: {
    overview:
      "Built on @ui-sdk/react/number-input for quantities, prices, percentages, and design inspector values. Supports Intl.NumberFormat display and parsing, Shift/Alt step modifiers, optional mouse wheel stepping, and a draggable NumberInputScrubArea.",
    useWhen: [
      "Quantity selectors, currency amounts, percentages, and dimension inspectors.",
      "Numeric controls that benefit from keyboard stepping, hold-to-repeat buttons, or drag scrubbing.",
    ],
    accessibility:
      "Follows the spinbutton keyboard model on a native text input with ArrowUp, ArrowDown, PageUp, PageDown, Home, and End. Step buttons stay out of the tab order, link with aria-controls, and localize labels via useMessages.",
    faq: [
      {
        question: "What value is submitted in a form when Intl formatting is enabled?",
        answer:
          "A hidden input submits the unformatted numeric value (such as 19.99 instead of $19.99), or an empty string when cleared.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
