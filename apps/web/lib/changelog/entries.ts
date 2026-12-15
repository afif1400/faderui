import type { ChangelogEntry } from "@/lib/changelog/types";

export const changelogEntries: ChangelogEntry[] = [
  {
    date: "2026-12-15",
    title: "A new home page and one control shape",
    summary:
      "The home page now shows the library at work in open, live cards, and every button, toggle, trigger and single-line field is a full pill on one height scale: 32, 36 or 44 px.",
    items: [
      {
        type: "improved",
        text: "Rebuilt the home page around working components, with a sound board that plays the synthesized presets and an agent console that runs real UI SDK actions.",
        href: "/",
        label: "Home",
      },
      {
        type: "improved",
        text: "Gave buttons, toggles, triggers and single-line inputs across the components and micro-interactions the same pill shape, made icon-only controls circles, and moved 40 and 48 px controls onto the 32, 36 and 44 px scale. Text areas and fields that wrap use 16 px corners.",
        href: "/components/button",
        label: "Button",
      },
      {
        type: "improved",
        text: "Redrew the preview image of every shared link to match the new home page, with real components from the library.",
      },
    ],
  },
  {
    date: "2026-12-13",
    title: "Wave 2 workflow components and wave 3 micro-interactions",
    summary:
      "Added interactive data, workflow, inline editing, dock, and notification primitives, plus studio-grade micro-interactions, built on @ui-sdk/core and Motion.",
    items: [
      {
        type: "new",
        text: "Added Data Table with column sorting, search filtering, row selection, a column visibility popover, keyboard focus, opt-in sound, and UI SDK agent actions.",
        href: "/components/data-table",
        label: "Data Table",
      },
      {
        type: "new",
        text: "Added Sortable List with pointer drag, keyboard grab-and-move, Motion layout spring transitions, opt-in pick-up/drop sounds, and UI SDK agent actions.",
        href: "/components/sortable-list",
        label: "Sortable List",
      },
      {
        type: "new",
        text: "Added Stepper with horizontal and vertical orientations, a spring progress rail, step completion state, keyboard navigation, opt-in sound, and UI SDK agent actions.",
        href: "/components/stepper",
        label: "Stepper",
      },
      {
        type: "new",
        text: "Added Inline Edit for click-to-edit headings and fields with Enter commit, instant Escape cancel, opt-in confirm/dismiss sounds, and UI SDK agent actions.",
        href: "/components/inline-edit",
        label: "Inline Edit",
      },
      {
        type: "new",
        text: "Added Floating Dock with pointer spring magnification, Tooltip labels, roving keyboard focus, reduced-motion safety, opt-in sound, and UI SDK agent actions.",
        href: "/components/floating-dock",
        label: "Floating Dock",
      },
      {
        type: "new",
        text: "Added Notification Stack with layered collapse, spring fan-out, single-item dismiss, clear-all, Escape collapse, opt-in sound, and UI SDK agent actions.",
        href: "/components/notification-stack",
        label: "Notification Stack",
      },
      {
        type: "new",
        text: "Added Scrub Number, a drag-to-scrub number field with Shift coarse and Alt fine steps, spinbutton keyboard stepping, notch and detent ticks, and UI SDK agent actions.",
        href: "/micro-interactions/scrub-number",
        label: "Scrub Number",
      },
      {
        type: "new",
        text: "Added Morph Button, a status button that springs its width and icon from idle to loading to success or error, announces each state, plays opt-in confirm and error sounds, and exposes UI SDK agent actions.",
        href: "/micro-interactions/morph-button",
        label: "Morph Button",
      },
      {
        type: "new",
        text: "Added Diff Slider, a before and after comparison with a draggable handle, arrow-key stepping, a tactile snap detent at the centre, opt-in sound, and UI SDK agent actions.",
        href: "/micro-interactions/diff-slider",
        label: "Diff Slider",
      },
      {
        type: "new",
        text: "Added Shortcut Recorder, a key-chord capture field with animated monochrome keycaps, a clear button, a conflict state, recording that Tab always leaves, opt-in sound, and UI SDK agent actions.",
        href: "/micro-interactions/shortcut-recorder",
        label: "Shortcut Recorder",
      },
      {
        type: "new",
        text: "Added Audio Meter, a minimal monochrome level meter with segmented bars or an oscilloscope line, a held peak marker, a latching clip indicator, and a UI SDK agent action, driven by levels you pass in with no microphone access.",
        href: "/micro-interactions/audio-meter",
        label: "Audio Meter",
      },
      {
        type: "new",
        text: "Added Marquee Strip, a restrained infinite ticker that pauses on hover, on focus within, and with its pause button, lays out statically under reduced motion, and exposes UI SDK agent actions.",
        href: "/micro-interactions/marquee-strip",
        label: "Marquee Strip",
      },
    ],
  },
  {
    date: "2026-12-12",
    title: "Monochrome Geist system and AI & agent-native components",
    summary:
      "Adopted a pure monochrome default palette with Geist typography, redesigned the homepage showcase and soundboard, and added five AI & agent-native UI components.",
    items: [
      {
        type: "new",
        text: "Added five AI & agent-native UI SDK components: AI Prompt Input, Reasoning Trace, Tool Call Card, Streaming Text, and Artifact Split View.",
        href: "/components/ai-prompt-input",
        label: "AI Prompt Input",
      },
      {
        type: "improved",
        text: "Switched default site and component tokens to pure monochrome (#09090b dark, #ffffff light) with Geist and Geist Mono, keeping color palettes one click away in Theme Studio.",
        href: "/themes",
        label: "Theme Studio",
      },
      {
        type: "improved",
        text: "Rebuilt the homepage with a live 3-column showcase, 97-item family directory, live UI SDK agent snapshot console, compact ownership proof strip, and developer FAQ; moved Slow-mo controls from the top bar into preview toolbars.",
      },
      {
        type: "improved",
        text: "Added family filtering and live search on /components, turned /sounds into a role-filtered Web Audio soundboard with inline explainer and CLI copy, and aligned component detail pages, docs, and Playground to flush hairline framing.",
        href: "/sounds",
        label: "Browse sounds",
      },
    ],
  },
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
