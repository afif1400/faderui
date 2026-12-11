import { defineCatalogItem } from "@/lib/catalog/types";

export const labelMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "label",
    name: "Label",
    description: "Experimental accessible label built on UI SDK that names and focuses any control by htmlFor, including switches and sliders.",
    file: "components/ui/label.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["form label", "control label", "ui sdk label", "accessible label"],
  },
  summary: "Accessible label that names and activates any UI SDK control.",
  seo: {
    title: "Label",
    description: "React Label component built on @ui-sdk/react/label (experimental) that names and focuses custom controls like switches and sliders.",
  },
  about: {
    overview: "Wraps @ui-sdk/react/label (marked @experimental in UI SDK 0.1.0-beta.25) so clicking a label focuses or toggles custom controls like Switch, Slider, or RadioGroup, not just native inputs.",
    useWhen: [
      "Standalone controls that sit outside a Field and still need a clickable accessible name.",
      "Compact settings rows pairing a label with a Switch or custom control.",
    ],
    accessibility: "Renders a native label element and delegates naming and click-to-focus behavior for non-native UI SDK controls. Use FieldLabel when inside a Field.",
    faq: [
      {
        question: "When should I use Label vs FieldLabel?",
        answer: "Use FieldLabel inside a Field so descriptions and errors wire automatically. Use Label for standalone controls outside a Field.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
