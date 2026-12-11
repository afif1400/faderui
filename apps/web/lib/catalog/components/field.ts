import { defineCatalogItem } from "@/lib/catalog/types";

export const fieldMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "field",
    name: "Field",
    description: "Accessible form field wrapper built on UI SDK that links labels, descriptions, validation errors, and fieldsets automatically.",
    file: "components/ui/field.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["form field", "field error", "fieldset", "form validation"],
  },
  summary: "Form field wiring labels, descriptions, and animated validation errors.",
  seo: {
    title: "Field",
    description: "Accessible React Field component built on @ui-sdk/react connecting labels, helper copy, and constraint validation errors.",
  },
  about: {
    overview: "Wraps @ui-sdk/react/field parts (Field, FieldLabel, FieldDescription, FieldError, FieldSet, FieldLegend, FieldGroup) with vertical, horizontal, and choice-card layouts.",
    useWhen: [
      "Pairing an Input, Select, or Switch with a visible label, helper text, and validation errors.",
      "Grouping related form controls inside a semantic FieldSet with a shared FieldLegend.",
    ],
    accessibility: "Automatically wires htmlFor, id, aria-describedby, and aria-invalid so screen readers announce descriptions and validation errors alongside the control.",
    faq: [
      {
        question: "When do FieldError messages appear?",
        answer: "UI SDK shows matching native constraint errors after a submit attempt and updates them live as the user edits the field.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
