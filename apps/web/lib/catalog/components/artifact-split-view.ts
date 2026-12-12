import { defineCatalogItem } from "@/lib/catalog/types";

export const artifactSplitViewMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "artifact-split-view",
    name: "Artifact Split View",
    description:
      "Resizable AI code and live preview workbench composing Fader UI Resizable and SegmentedControl with version switching, split/preview/code modes, and copy action.",
    file: "components/ui/artifact-split-view.tsx",
    badge: "new",
    launchedAt: "2026-12-12",
    keywords: [
      "artifact split view",
      "code preview workbench",
      "ai artifact panel",
      "split view",
      "version switcher",
    ],
  },
  summary: "Resizable code-and-preview AI artifact workbench with version switching.",
  seo: {
    title: "Artifact Split View",
    description:
      "Interactive React Artifact Split View built on Fader UI Resizable and SegmentedControl with Split/Preview/Code modes, version switching, and UI SDK agent support.",
  },
  about: {
    overview:
      "Combines Fader UI's Resizable panes and SegmentedControl into a ready-to-drop AI artifact panel. Supports drag and keyboard pane resizing, Split / Preview / Code layout switching, multi-version history, and one-click source copying.",
    useWhen: [
      "Building an AI coding workbench, generative UI canvas, or side-by-side code and preview drawer.",
      "Letting users and agents switch between artifact revisions and view modes cleanly.",
    ],
    accessibility:
      "Provides labeled code and preview landmark regions, keyboard-steppable splitter handle from @ui-sdk/react/resizable, roving radio focus on mode and version switchers, and localized labels via useMessages.",
    faq: [
      {
        question: "Can I use ArtifactSplitView with a single version?",
        answer:
          "Yes. Pass code and preview directly without versions and the version switcher hides automatically.",
      },
      {
        question: "Can view mode and active version be controlled externally?",
        answer:
          "Yes. Pass mode/onModeChange and versionId/onVersionChange for full external control, or defaultMode/defaultVersionId for uncontrolled state.",
      },
    ],
  },
  picker: [
    {
      ask: "AI artifact panel, split code and preview workbench with version switcher",
      install: ["artifact-split-view"],
      avoid: "Avoid manually wiring `resizable` and `segmented-control` for code/preview artifact panels.",
    },
  ],
  dates: { publishedAt: "2026-12-12", updatedAt: "2026-12-12" },
});
