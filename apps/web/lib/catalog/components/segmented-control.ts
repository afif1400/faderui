import { defineCatalogItem } from "@/lib/catalog/types";

export const segmentedControlMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "segmented-control",
    name: "Segmented Control",
    description:
      "Animated segmented radio control with a GPU-isolated spring-gliding active pill indicator, optional hover preview, and form support.",
    file: "components/ui/segmented-control.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["segmented control", "pill selector", "view switcher", "sliding indicator", "radio buttons"],
  },
  summary: "Segmented radio selector with a spring-gliding active pill indicator.",
  seo: {
    title: "Segmented Control",
    description:
      "Animated React Segmented Control built on @ui-sdk/react with a GPU-isolated sliding pill indicator, keyboard arrows, and form support.",
  },
  about: {
    overview:
      "Isolates UI SDK's segmented control behind clean Fader UI props. Renders a spring-gliding active pill automatically from UI SDK's measured indicator variables and supports horizontal or vertical layouts.",
    useWhen: [
      "Compact view switchers (List, Grid, Board) or density controls with two to five mutually exclusive options.",
      "Settings selectors that need radio-group keyboard semantics and form submission with a tactile sliding pill.",
    ],
    accessibility:
      "Follows the WAI-ARIA radio group pattern with one tab stop, arrow-key selection across enabled segments, hidden native radios for forms, and instant indicator placement under reduced motion.",
    faq: [
      {
        question: "Can the sliding indicator follow pointer hover?",
        answer:
          "Yes. Pass followHover on SegmentedControl to preview the hovered segment and return to the active item when the pointer leaves.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A compact segmented pill switcher with a gliding active indicator",
      install: ["segmented-control"],
      avoid: "Use `tabs` when each option reveals its own content panel and `radio` for vertical form lists.",
    },
  ],
});
