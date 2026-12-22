import type { ChangelogEntry } from "@/lib/changelog/types";

export const changelogEntries: ChangelogEntry[] = [
  {
    date: "2026-12-22",
    title: "A copy that fails now says so",
    summary:
      "A browser can refuse to copy, for example inside an embedded page. Artifact Split View and Tool Call Card now show that the copy failed, and screen readers hear it.",
    items: [
      {
        type: "fixed",
        text: "Artifact Split View shows Failed with a red cross when the browser refuses a copy. Before, nothing happened.",
        href: "/components/artifact-split-view",
        label: "Artifact Split View",
      },
      {
        type: "fixed",
        text: "Tool Call Card shows Copy failed with a red cross when the browser refuses a copy. Before, it said Copied.",
        href: "/components/tool-call-card",
        label: "Tool Call Card",
      },
    ],
  },
  {
    date: "2026-12-17",
    title: "Clearer edge cases in Marquee Strip and Combobox",
    summary:
      "A Marquee Strip with a speed of 0 does not scroll, and an agent that asks it to pause or play now gets a clear error instead of a call that changes nothing. A Combobox select-all row with no text of its own now shows its label.",
    items: [
      {
        type: "fixed",
        text: "At speed 0 the pause and play agent actions on Marquee Strip now fail and say the speed is 0, as they already do under reduced motion.",
        href: "/micro-interactions/marquee-strip",
        label: "Marquee Strip",
      },
      {
        type: "fixed",
        text: "A Combobox select-all row with no text of its own now shows the selectAll label, Select all in English, next to its box, and is as tall as the other rows.",
        href: "/components/combobox",
        label: "Combobox",
      },
    ],
  },
  {
    date: "2026-12-16",
    title: "Agent-side pieces and ten everyday components",
    summary:
      "Five components that show a person what an agent is doing on the live page and let them steer it, plus ten everyday pieces. Each one gives the UI SDK agent bridge an entry of its own. A check of every documented prop on all 101 components and micro-interactions also led to the fixes below.",
    items: [
      {
        type: "new",
        text: "Added Agent Cursor, an on-page cursor that glides to each control an AI agent changes or presses, rings it, and says what happened.",
        href: "/components/agent-cursor",
        label: "Agent Cursor",
      },
      {
        type: "new",
        text: "Added Agent Status Bar, a pill that shows what an AI agent is doing, when it waits for you, and a Stop button that ends the turn.",
        href: "/components/agent-status-bar",
        label: "Agent Status Bar",
      },
      {
        type: "new",
        text: "Added Agent Action Log, a live list of what an agent, a person and the app changed and which buttons the agent pressed, with step back and forward and undo for only the agent's changes.",
        href: "/components/agent-action-log",
        label: "Agent Action Log",
      },
      {
        type: "new",
        text: "Added Agent Confirm, an on-page banner that holds an agent's step until a person allows or denies it.",
        href: "/components/agent-confirm",
        label: "Agent Confirm",
      },
      {
        type: "new",
        text: "Added Agent Permissions, a panel where a person sets Allow, Ask or Deny for each control an agent can use.",
        href: "/components/agent-permissions",
        label: "Agent Permissions",
      },
      {
        type: "new",
        text: "Added Code Block with file tabs, copy, line numbers, marked lines that glide, a fold for long files, optional Shiki highlighting that follows the theme, and UI SDK agent actions.",
        href: "/components/code-block",
        label: "Code Block",
      },
      {
        type: "new",
        text: "Added Alert, an inline callout in four tones with an icon that draws itself, a dismiss that folds the space away, and UI SDK agent actions.",
        href: "/components/alert",
        label: "Alert",
      },
      {
        type: "new",
        text: "Added Badge with five tones, three variants, a rolling count, a remove that closes its gap, and UI SDK agent actions.",
        href: "/components/badge",
        label: "Badge",
      },
      {
        type: "new",
        text: "Added Breadcrumb with router links, a menu for the middle of long paths, crumbs that slide as you move, and UI SDK agent actions.",
        href: "/components/breadcrumb",
        label: "Breadcrumb",
      },
      {
        type: "new",
        text: "Added Empty State with an icon on a small mixing desk or your own picture, a title, help text and actions that arrive in order, and UI SDK agent actions.",
        href: "/components/empty-state",
        label: "Empty State",
      },
      {
        type: "new",
        text: "Added Skeleton with one beam of light crossing every shape, a soft hand-over to the real content, and a loading state agents can read.",
        href: "/components/skeleton",
        label: "Skeleton",
      },
      {
        type: "new",
        text: "Added Spinner, three small faders riding in turn, with a still glyph under reduced motion and a pending label agents can read.",
        href: "/components/spinner",
        label: "Spinner",
      },
      {
        type: "new",
        text: "Added Stat Card with rolling digits, a change figure with direction and tone, an inline trend line, and values agents can read.",
        href: "/components/stat-card",
        label: "Stat Card",
      },
      {
        type: "new",
        text: "Added Theme Toggle for light, system and dark, with a thumb that turns from sun to crescent, an optional reveal that opens the new theme across the page, and a value agents can set.",
        href: "/micro-interactions/theme-toggle",
        label: "Theme Toggle",
      },
      {
        type: "new",
        text: "Added Expandable Card, which grows over what follows it so the page never shifts, closes on Escape, and can be opened and closed by an agent.",
        href: "/components/expandable-card",
        label: "Expandable Card",
      },
      {
        type: "fixed",
        text: "A className written as a function of the part's state now reaches the element on every part that documents it. It was dropped without a warning on more than 330 parts in 57 components.",
        href: "/components",
        label: "Components",
      },
      {
        type: "improved",
        text: "Props tables no longer print raw doc tags, show one default per prop, list 151 props that worked but had no row, print long types in full, and show the object types a prop refers to, such as a list's item shape.",
        href: "/components/accordion",
        label: "Accordion API",
      },
      {
        type: "fixed",
        text: "A Dialog with presentation sheet now sits on the bottom edge of the screen, also on a phone with reduced motion.",
        href: "/components/dialog",
        label: "Dialog",
      },
      {
        type: "fixed",
        text: "Toast regions now follow side and align, collapse into a stack when expanded is off, and show the cancel button a toast asks for.",
        href: "/components/toast",
        label: "Toast",
      },
      {
        type: "fixed",
        text: "Toasts in the default stack now sit 8 px apart instead of touching.",
        href: "/components/toast",
        label: "Toast",
      },
      {
        type: "fixed",
        text: "A Slider thumb now has an accessible name, Value by default, set with labels.thumb. A field label still wins.",
        href: "/components/slider",
        label: "Slider",
      },
      {
        type: "fixed",
        text: "Select, Menu and Listbox draw data items with the same styling as composed parts. Select, Switch and Tabs play their sound only when the change is kept, and Token Input plays it for every token added or removed.",
        href: "/components/select",
        label: "Select",
      },
      {
        type: "fixed",
        text: "Scrub Number stays inside min and max when they have more decimals than the step, can reach both ends, and no longer shows floating-point noise for steps such as 0.7.",
        href: "/micro-interactions/scrub-number",
        label: "Scrub Number",
      },
      {
        type: "fixed",
        text: "Hold to Confirm ends the hold when it is disabled part way through. Before, it could stay stuck or confirm with nobody pressing.",
        href: "/micro-interactions/hold-to-confirm",
        label: "Hold to Confirm",
      },
      {
        type: "fixed",
        text: "A controlled Sortable List now fails an agent's move when the app refuses it, so the agent sees the order that is on the page.",
        href: "/components/sortable-list",
        label: "Sortable List",
      },
      {
        type: "fixed",
        text: "Streaming Text calls onComplete for instant text and under reduced motion, and labels.regionLabel names the text block.",
        href: "/components/streaming-text",
        label: "Streaming Text",
      },
      {
        type: "fixed",
        text: "Waterfall respects disabled on a span, and visibleWaterfallRows returns the depth and hasChildren fields its type promises.",
        href: "/components/waterfall",
        label: "Waterfall",
      },
      {
        type: "fixed",
        text: "AI Prompt Input shows the controlled value the app keeps and names the composer with labels.formLabel. Artifact Split View follows the newest version until a person picks one.",
        href: "/components/ai-prompt-input",
        label: "AI Prompt Input",
      },
      {
        type: "fixed",
        text: "Color Picker accepts a style function on its parts, names the default channel field Blue in sRGB, and disables its trigger with the picker.",
        href: "/components/color-picker",
        label: "Color Picker",
      },
      {
        type: "fixed",
        text: "Carousel indicators always have a name, also outside the carousel or without a page number. Checkbox and Combobox hide a kept-mounted check on items that are not checked.",
        href: "/components/carousel",
        label: "Carousel",
      },
      {
        type: "fixed",
        text: "Command Status shows plain match counts, with new noResults and oneResult labels. A disabled Data Table keeps its filter, and its scroll hint label is used.",
        href: "/components/command",
        label: "Command",
      },
      {
        type: "fixed",
        text: "Date Picker names the start input of a custom range. Time Input uses a label that equals the English default. Password Input announces Caps Lock with labels.capsLock.",
        href: "/components/date-picker",
        label: "Date Picker",
      },
      {
        type: "fixed",
        text: "Notification Stack reports the collapse after the last card is dismissed and calls your onKeyDown. Share Bar ignores Escape while disabled instead of throwing.",
        href: "/components/notification-stack",
        label: "Notification Stack",
      },
      {
        type: "fixed",
        text: "Reasoning Trace and Tool Call Card use every label in their labels prop. Image Cropper's exported shape and mode types match the props, and Inline Edit types defaultValue as a string.",
        href: "/components/reasoning-trace",
        label: "Reasoning Trace",
      },
      {
        type: "fixed",
        text: "Corrected prop docs that said something the component does not do: popup sideOffset and pendingAnnouncement defaults, close button disabled text, the Select search props, and count on Like Button and Reaction Pill.",
        href: "/components/popover",
        label: "Popover API",
      },
      {
        type: "fixed",
        text: "In a linear Stepper an agent must go to a step before it can complete it, so it can no longer skip past a locked step.",
        href: "/components/stepper",
        label: "Stepper",
      },
      {
        type: "fixed",
        text: "A Dialog shown as a sheet closes at once on Escape, like the centred dialog.",
        href: "/components/dialog",
        label: "Dialog",
      },
      {
        type: "fixed",
        text: "Sortable List announces a keyboard or step-button move only when the list really moved, and no longer calls onReorder for a pick-up that is cancelled.",
        href: "/components/sortable-list",
        label: "Sortable List",
      },
      {
        type: "fixed",
        text: "Scrub Number takes infinite bounds, follows min and max when they change, works with any mix of step sizes, and keeps your own aria-describedby.",
        href: "/micro-interactions/scrub-number",
        label: "Scrub Number",
      },
      {
        type: "fixed",
        text: "Tool Call Card and Reasoning Trace carry their own data-slot on the root instead of collapsible, so CSS can target them. Tool Call Card disables Copy when there is no payload.",
        href: "/components/tool-call-card",
        label: "Tool Call Card",
      },
      {
        type: "fixed",
        text: "Data Table keeps empty values last in both sort directions. A Waterfall drawn from items with three columns puts its bars in the timeline column.",
        href: "/components/data-table",
        label: "Data Table",
      },
      {
        type: "fixed",
        text: "AI Prompt Input honours a maxHeight above 208 px and hides the Enter hint when Enter does not send. Artifact Split View keeps your aria-label, says Copied only after a real copy, and can start with a pane under 28 percent.",
        href: "/components/ai-prompt-input",
        label: "AI Prompt Input",
      },
      {
        type: "fixed",
        text: "Color Picker labels now name the area and slider thumbs. Date Input and Date Picker use a label that equals the English default. A Combobox select-all row without text has a name for screen readers.",
        href: "/components/color-picker",
        label: "Color Picker",
      },
      {
        type: "fixed",
        text: "Agent Cursor says Unfolded and Folded for a fold and reads a pause as turned off. Agent Status Bar counts time from the start of the turn, also when the timer is switched on part way through.",
        href: "/components/agent-cursor",
        label: "Agent Cursor",
      },
      {
        type: "fixed",
        text: "Alert, Breadcrumb and Empty State offer an agent only the actions that can work. Breadcrumb draws no separator when separator is null.",
        href: "/components/breadcrumb",
        label: "Breadcrumb",
      },
      {
        type: "fixed",
        text: "Audio Meter can draw one to three segments, Diff Slider takes steps finer than two decimals, Marquee Strip stands still at speed 0, and Shortcut Recorder announces a shortcut only once it is set. Disclosure Chevron and Morph Button keep a native aria-controls and aria-labelledby.",
        href: "/micro-interactions/audio-meter",
        label: "Audio Meter",
      },
      {
        type: "fixed",
        text: "Marquee Strip no longer shows its pause button at speed 0, where nothing scrolls and the button did nothing.",
        href: "/micro-interactions/marquee-strip",
        label: "Marquee Strip",
      },
      {
        type: "improved",
        text: "Tabs, Switch, Input and Tool Call Card export the controller creator their docs name, and Color Picker exports createPopoverController. Image Cropper stays silent while its image loads.",
        href: "/components/tabs",
        label: "Tabs",
      },
      {
        type: "improved",
        text: "Stricter types: Avatar no longer accepts fallbackDelay, Alert no longer accepts tabIndex, and Copy Badge, Like Button, Reaction Pill, Expandable Search and Share Bar no longer accept children. None of these ever had an effect.",
        href: "/components/avatar",
        label: "Avatar",
      },
      {
        type: "improved",
        text: "The agent component and Code Block pages explain their helper functions, Select shows the real types of its data and search props, and more prop descriptions say what the prop does at its edges.",
        href: "/components/agent-permissions",
        label: "Agent Permissions",
      },
    ],
  },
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
