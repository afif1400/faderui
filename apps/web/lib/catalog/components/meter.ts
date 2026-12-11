import { defineCatalogItem } from "@/lib/catalog/types";

export const meterMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "meter",
    name: "Meter",
    description:
      "Semantic gauge meter built on UI SDK with HTML-standard low, high, and optimum threshold tones (success, warning, destructive), label, and formatted value.",
    file: "components/ui/meter.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["meter", "gauge", "quota bar", "threshold meter", "ui sdk meter"],
  },
  summary: "Semantic gauge meter with low, high, and optimum threshold tone styling.",
  seo: {
    title: "Meter",
    description:
      "Accessible React Meter built on @ui-sdk/react with semantic low, high, and optimum threshold tones, formatted readouts, and smooth bar fill.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/meter with HTML-standard low, high, and optimum threshold evaluation that automatically maps readings to Fader UI's success, warning, and destructive tokens. Supports custom Intl.NumberFormat units and smooth glide fill transitions.",
    useWhen: [
      "Displaying scalar measurements such as disk usage, API rate quotas, battery charge, or memory pressure.",
      "Highlighting healthy, warning, and critical capacity bands automatically from threshold props.",
    ],
    accessibility:
      "Exposes role='meter' with aria-valuemin, aria-valuemax, aria-valuenow, and aria-valuetext named by MeterLabel or aria-label, hiding the duplicate visual readout from screen readers.",
    faq: [
      {
        question: "How do low, high, and optimum determine the meter color?",
        answer: "Values in the same region as optimum render in success, adjacent regions render in warning, and the opposite extreme renders in destructive.",
      },
      {
        question: "Can I set an explicit tone without thresholds?",
        answer: "Yes. Pass tone='accent' | 'success' | 'warning' | 'destructive' on Meter to override automatic threshold resolution.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
