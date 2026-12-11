import type { ChangelogEntry } from "@/lib/changelog/types";

export const changelogEntries: ChangelogEntry[] = [
  {
    date: "2026-12-11",
    title: "Safer installs into shadcn apps",
    items: [
      {
        type: "fixed",
        text: "Components installed into a shadcn app now keep the app's own accent color, Tailwind ease utilities and lib/utils.ts. Fader UI's highlight is its own fader-accent color, its curves are ease-fader-in, ease-fader-out and ease-fader-in-out, and items no longer ship a second lib/utils.ts.",
        href: "/docs/theme",
        label: "Theme setup",
      },
      {
        type: "improved",
        text: "Install commands use npx shadcn@latest and the item's registry URL, which works with no components.json setup.",
      },
    ],
  },
  {
    date: "2026-12-10",
    title: "Fader UI v1.0.0",
    summary:
      "Complete v1 web library across three sections: 55 UI SDK components, 14 curated micro-interactions, and 28 synthesized Web Audio sound presets.",
    items: [
      {
        type: "new",
        text: "Shipped all 55 canonical @ui-sdk/react components (inputs, selection & toggles, overlays & popups, menus & commands, search & date/color pickers, disclosure & layout, and media/data widgets) with unified Motion language, Speed fader support, reduced-motion safety, and agent operability.",
        href: "/components",
        label: "Browse components",
      },
      {
        type: "new",
        text: "Added 14 curated micro-interactions built on UI SDK custom primitives (Copy Button, Copy Badge, Like Button, Bookmark Button, Hold to Confirm, Expandable Search, Share Bar, Rolling Counter, Reaction Pill, Magnetic Button, Disclosure Chevron, Save Indicator, Status Dot, and Spotlight Card).",
        href: "/micro-interactions",
        label: "Browse micro-interactions",
      },
      {
        type: "new",
        text: "Built a zero-dependency Web Audio synthesis engine with 28 tactile UI sound presets spanning clicks, ticks, toggles, alerts, transitions, and drag feedback.",
        href: "/sounds",
        label: "Browse sounds",
      },
      {
        type: "improved",
        text: "Swapped all docs site chrome, search palette, Theme Studio, and Playground onto Fader UI v1 components and redesigned the homepage showcase for full-scale live previews.",
      },
    ],
  },
];
