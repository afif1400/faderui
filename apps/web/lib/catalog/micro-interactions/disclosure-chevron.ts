import { defineCatalogItem } from "@/lib/catalog/types";

export const disclosureChevronMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "disclosure-chevron",
    name: "Disclosure Chevron",
    description:
      "Animated disclosure trigger button with spring-rotated chevron, aria-expanded state, optional sound, and UI SDK agent toggle actions.",
    file: "components/micro/disclosure-chevron.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["disclosure chevron", "expand button", "rotating chevron", "micro interaction"],
  },
  summary: "Disclosure trigger button with spring-rotated chevron and aria-expanded.",
  seo: {
    title: "Disclosure Chevron",
    description:
      "Animated React DisclosureChevron micro-interaction with spring chevron rotation, aria-expanded and aria-controls wiring, and UI SDK agent actions.",
  },
  about: {
    overview:
      "Backs a clean disclosure button with a UI SDK custom primitive supporting controlled or uncontrolled expansion and spring chevron rotation for down or right indicators.",
    useWhen: [
      "Tree rows, collapsible log groups, inline advanced settings, and expandable cards.",
      "Standalone disclosure triggers where a full accordion group is unnecessary.",
    ],
    accessibility:
      "Maintains aria-expanded and optional aria-controls on a native button, snaps chevron orientation immediately under reduced motion, and exposes toggle and setExpanded to UI SDK agents.",
    faq: [
      {
        question: "Can the chevron point right like a file tree row?",
        answer:
          "Yes. Set direction to right and chevronPosition to start to rotate smoothly from 0 to 90 degrees.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
