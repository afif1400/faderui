---
name: faderui
description: Find and install Fader UI (@faderui) animated, agent-operable React components, micro-interactions, and synthesized UI sounds from the public MCP server or shadcn registry. Reach for it when a task needs animated UI controls (buttons, dialogs, selects, tabs, switches, menus, popovers, drawers, date pickers), focused micro-interactions (copy, like, confirm), or Web Audio UI sounds. It turns a request into the exact @faderui install slug, so you install a tested component rather than writing a custom control from scratch.
---

# Fader UI

Fader UI ships copy-paste source across three web sections — `components` (built on `@ui-sdk/react` and Motion), `micro-interactions`, and `sounds` (zero-dependency Web Audio presets). You install them through the public MCP server or from the `@faderui` registry with the shadcn CLI.

The [AI agents guide](http://localhost:3000/docs/ai-agents) lists the live endpoints and setup steps.
`http://localhost:8787/mcp` is the public MCP server (free, stateless Streamable HTTP, no API key required).

## Workflow

1. Find the component. With the MCP server connected, call `search_components` or `list_components` (optionally filtered by category: `components`, `micro-interactions`, or `sounds`). Without MCP, fetch the live index:

```bash
curl -fsS http://localhost:3000/r
```

2. Install using the exact slug from `install_slugs`. Each component has one canonical install slug (extra styles are props and examples on the same page). Call MCP `get_install_command` to verify a slug first.
3. Read the docs before you write code. Call MCP `get_component_docs` or fetch `http://localhost:3000/r/<slug>.md` for usage examples, props with types and defaults, exported data types, and accessibility notes. To inspect source directly, call MCP `get_component` or run:

```bash
npx shadcn@latest view @faderui/<slug>
```

The first time a project installs a Fader UI component, call MCP `get_setup` or read `http://localhost:3000/docs/theme`. Components built on `@ui-sdk/react` also need `@import "@ui-sdk/core/layer.css";` as the first line of the stylesheet so the `ui-sdk` CSS layer stays below Tailwind's. If a component uses Fader UI's extra theme tokens, the shadcn CLI adds them automatically; for manual installs, add `http://localhost:3000/r/theme.json` or paste `http://localhost:3000/theme.css` once.

4. Write every file the MCP server returns (adjusting paths and import aliases to match the project) and install its npm dependencies, or install with the user's package manager:

```bash
# Direct registry URL (works immediately with no components.json setup)
npx shadcn@latest add http://localhost:3000/r/<slug>.json
# or once @faderui is configured in components.json
npx shadcn@latest add @faderui/<slug>
```

5. Import the named exports from the added files. There is no `faderui` runtime package.

Treat the live registry as the authority. Use the picker table below only to distinguish similar items.

## Picker

<!-- picker:start (generated from lib/agent-picker.ts; run bun scripts/sync-skill.ts) -->

| User asks for | Install `@faderui/...` | Avoid |
| --- | --- | --- |
| A stacked list of expandable FAQ or settings sections | `accordion` | Use `collapsible` for a single standalone disclosure section. |
| agent activity log, undo what the AI changed, history of agent and human changes | `agent-action-log` | Avoid `timeline` for live page changes; it shows events you pass in and cannot undo them. |
| approve an agent's step, human in the loop, confirm before the AI pays, sends or deletes | `agent-confirm` | Avoid `alert-dialog` for an agent's step; it confirms the person's own action and does not answer the agent bridge. |
| show a person where an AI agent is acting on the live page, agent cursor, agent presence | `agent-cursor` | Avoid `tool-call-card` for this; it lists calls in a chat. Use `agent-status-bar` for the state of the whole turn. |
| agent permissions, what the AI may touch, allow ask deny per control | `agent-permissions`, `agent-confirm` | Avoid hand-building switches for agent access; they do not enforce anything on the agent bridge. |
| show what an AI agent is doing now, with a Stop button | `agent-status-bar` | Avoid `save-indicator` for agent state; it is for autosave. Use `agent-cursor` to point at the control being changed. |
| AI chat input, prompt composer, message box with attachments | `ai-prompt-input` | Avoid bare `textarea` when you need attachment chips and send/stop morphing. |
| an inline message about a problem, a warning or good news | `alert` | Avoid `toast` for a message that must stay on the page, and `alert-dialog` unless you are asking for confirmation. |
| A confirmation dialog for destructive or irreversible actions | `alert-dialog` | Use `dialog` for general modals and `hold-to-confirm` for inline hold confirmations. |
| AI artifact panel, split code and preview workbench with version switcher | `artifact-split-view` | Avoid manually wiring `resizable` and `segmented-control` for code/preview artifact panels. |
| A freeform text input with filtered autocomplete suggestions | `autocomplete` | Use `combobox` when values must come from a known option set. |
| a small label, tag or count, with optional remove | `badge` | Avoid `status-dot` for labels and counts; it is for live presence. |
| a trail that shows where the page sits, breadcrumbs | `breadcrumb` | Avoid `pagination` for a path; it moves between pages of one list. |
| A button with press motion and async loading state | `button` | Use `copy-button` for clipboard copy and `like-button` for stateful favorites. |
| a stack of cards to swipe through and decide on one at a time | `card-stack` | Use `carousel` to browse slides and `notification-stack` for notices. |
| a mixer channel strip, volume fader in dB, mute and solo | `channel-fader` | Use `slider` for a simple volume control and `audio-meter` for a level with no fader. |
| a chat bubble or message row with avatar, name, time and delivery status | `chat-message` | Use `ai-prompt-input` for the box people type in and `streaming-text` for text that arrives bit by bit. |
| sources, footnotes or numbered references in an AI answer | `citations` | Avoid plain `hover-card` for sources; it has no numbers and no source list. |
| code with copy, file tabs, line numbers or marked lines | `code-block` | Avoid `tabs` for code files; use it for panels that are not code. |
| A color picker with 2D color area, hue/alpha sliders, and swatches | `color-picker` | Use `slider` for generic numeric ranges. |
| A searchable single- or multi-select dropdown with chips | `combobox` | Use `select` for short fixed option lists without typing and `autocomplete` for freeform text. |
| A searchable command palette or quick-jump launcher | `command`, `dialog` | Use `combobox` for form option selection and `autocomplete` for freeform text suggestions. |
| how full an AI model's context window is, token usage | `context-meter` | Use `progress` for a task that moves toward done and `meter` for other measured amounts. |
| a chat scroll area that sticks to the newest message and has a jump to latest button | `conversation` | Avoid plain `scroll-area` for a chat; it does not follow new messages. |
| data table, sortable table, filterable table with row selection and column visibility | `data-table` | Avoid hand-rolling raw HTML `<table>` when you need sorting, filtering, selection, and agent actions. |
| A date or date-range picker with a popup calendar | `date-picker` | Use `date-input` for keyboard-only segmented entry and `calendar` for an inline always-visible calendar. |
| A modal dialog for focused tasks or forms | `dialog` | Use `toast` for non-blocking status notifications. |
| review, approve or reject an AI agent's code change, a diff viewer | `diff-review` | Use `code-block` for code with no change to decide on and `diff-slider` to compare two images. |
| A slide-over sheet or draggable bottom drawer | `drawer` | Use `dialog` for centered modal forms. |
| what a list or search shows when it has nothing, empty state | `empty-state` | Avoid `alert` for an empty list; it is for a problem on a page that has content. |
| a parametric equalizer with bands you drag on a frequency curve | `eq-curve` | Use a row of `channel-fader`s or `slider`s for a graphic EQ with fixed bands. |
| a card that expands in place to show more detail | `expandable-card` | Avoid `accordion` for a single card; it is for a stacked list of sections. |
| a card that flips to show its back, flashcards | `flip-card` | Use `expandable-card` to show more detail in place. |
| floating dock, macOS-style magnified action bar, icon toolbar with tooltips | `floating-dock` | Avoid `toolbar` or `menubar` when you want a floating icon dock with pointer spring magnification. |
| a speedometer style dial for one reading with named zones | `gauge` | Use `meter` for a straight bar and `knob` when people set the value. |
| An interactive image cropper with zoom, rotation, aspect ratio, and export helper | `image-cropper` | Use `file-input` for file selection and drag-and-drop uploads. |
| inline edit, click-to-edit heading or title, rename text in place | `inline-edit` | Avoid bare `input` when a heading or label should read like static text until clicked. |
| a jog or shuttle wheel to step through video frames or fine-tune a value | `jog-wheel` | Use `knob` for a value with a start and an end. |
| a rotary knob or dial for audio and synth settings | `knob` | Use `slider` for a plain range in a form and `scrub-number` for a compact inspector field. |
| A dropdown action menu or right-click context menu | `menu` | Use `select` for choosing a form value and `menubar` for desktop menu bars. |
| copy, thumbs up, regenerate and edit buttons under an AI reply | `message-actions` | Avoid `toolbar` here; it has no feedback or copy states. Use `copy-button` for a single copy action. |
| previous and next through regenerated or edited versions of one chat message, 2 of 3 | `message-branches` | Avoid `pagination` or `carousel` for versions of a reply; they do not mark a new one or keep the message's height smooth. |
| follow-up messages that wait while the AI is still answering, a prompt queue | `message-queue` | Avoid a bare `sortable-list`; it has no send now, pause or next message. |
| an AI model picker with context size, price and reasoning effort | `model-selector` | Avoid `select` when people compare models before they choose. |
| notification stack, expandable notification tray, stacked alerts with clear all | `notification-stack` | Avoid `toast` when notifications should persist in an expandable stacked tray instead of auto-dismissing. |
| An interactive floating panel anchored to a button | `popover` | Use `tooltip` for short non-interactive hints and `hover-card` for read-only hover previews. |
| starter prompts or follow-up questions as chips in an AI chat | `prompt-suggestions` | Avoid `segmented-control` for prompts; it picks one lasting option. |
| AI thinking indicator, chain-of-thought disclosure, reasoning steps | `reasoning-trace` | Avoid plain `collapsible` or `accordion` when displaying timed AI thinking steps. |
| A compact segmented pill switcher with a gliding active indicator | `segmented-control` | Use `tabs` when each option reveals its own content panel and `radio` for vertical form lists. |
| A dropdown select menu to pick from options | `select` | Use `tabs` for switching between visible views in place. |
| app side navigation that collapses to icons and becomes a drawer on phones | `sidebar` | Use `navigation-menu` for a top site menu and `tree` for files or outlines. |
| a loading placeholder in the shape of the content | `skeleton` | Avoid `spinner` when you know the shape of what is loading. |
| A single- or dual-thumb range slider with keyboard stepping | `slider` | Use `number-input` for exact numeric typing and `meter` for read-only threshold gauges. |
| sortable list, drag-and-drop list, reorderable rows with keyboard support | `sortable-list` | Avoid plain `listbox` when users need to reorder items rather than pick a value. |
| a small loading indicator for work with no known length | `spinner` | Avoid `spinner` when you know how far along the work is; use `progress`. |
| a KPI or metric tile with a change figure and sparkline | `stat-card` | Avoid `meter` for a headline number; it shows a value inside a range. |
| a drum machine grid or beat step sequencer | `step-sequencer` | Avoid `data-table` or a grid of `checkbox`es; they cannot paint or show a playhead. |
| stepper, multi-step wizard bar, horizontal or vertical workflow steps | `stepper` | Avoid `progress` or `timeline` when users need clickable workflow steps with completion state. |
| AI streaming text, token reveal, LLM response typewriter with pause and skip | `streaming-text` | Avoid unguarded setInterval typewriter effects that ignore prefers-reduced-motion. |
| An on/off toggle switch for settings | `switch` | Use `like-button` for social favorites or `button` for one-shot actions. |
| Animated tabs with a sliding active indicator | `tabs` | Use `select` when choosing a single form value from a compact popup list. |
| tap along to find the BPM or tempo | `tap-tempo` | Use `number-input` or `scrub-number` when the tempo is only typed. |
| an AI agent's plan or to-do list that updates as it works | `task-plan` | Use `stepper` for steps a person clicks through and `tool-call-card` for a single call. |
| an animated terminal that types commands and prints their output | `terminal` | Use `code-block` for code or commands that do not play. |
| the thinking or typing state before an AI reply starts | `thinking-indicator` | Use `reasoning-trace` to show the steps of the thinking and `spinner` for loading outside a chat. |
| Non-blocking toast notifications with actions | `toast` | Use `dialog` when the user must respond before continuing. |
| ask before an AI tool call runs, allow once, always allow or deny in the chat | `tool-approval` | Use `agent-confirm` for an agent's steps on the page itself and `tool-call-card` to show a call and its result. |
| AI tool call inspector, MCP call card, function call args and result viewer | `tool-call-card` | Avoid hand-building nested `collapsible` and `tabs` for tool call payloads. |
| A brief hover or focus hint with an optional shortcut | `tooltip` | Use `popover` for interactive controls inside a popup. |
| play, stop, record and loop controls with a timeline for audio or animation | `transport-bar` | Use `slider` for a plain scrub bar with no transport. |
| A hierarchical file or outline tree with expand/collapse and selection | `tree` | Use `listbox` for flat lists and `menu` for transient action popups. |
| a microphone button that records speech for dictation or a voice prompt | `voice-input` | Use `audio-meter` when you only show a level and record nothing. |
| A nested request trace or performance span waterfall chart | `waterfall` | Use `timeline` for chronological activity feeds and status steps. |
| an audio waveform to seek, select, loop and mark | `waveform-scrubber` | Use `transport-bar` for play and record controls with no waveform and `audio-meter` for a live level. |
| an XY pad or 2D slider that sets two values at once | `xy-pad` | Use `color-picker` for colours and two `slider`s when the values are set apart. |
| An audio level meter, VU meter, or oscilloscope readout | `audio-meter` | Use `meter` for a static gauge such as storage used, and `progress` for task progress. |
| A copy-to-clipboard button with checkmark feedback | `copy-button` | Use `button` for general actions. |
| A before and after comparison slider for images or UI | `diff-slider` | Use `slider` for picking a numeric value and `resizable` for adjustable panes. |
| A compact search icon button that morphs into an inline search field | `expandable-search` | Use `command` for full modal quick-jump search palettes. |
| An inline press-and-hold confirmation button with progress fill | `hold-to-confirm` | Use `alert-dialog` when the user needs to read a detailed warning before confirming. |
| An animated heart or favorite toggle button | `like-button` | Use `switch` for binary settings. |
| A scrolling marquee or ticker strip of short status items | `marquee-strip` | Use `carousel` for slides people page through and `toast` for one-off notifications. |
| A submit or save button that morphs through loading, success, and error states | `morph-button` | Use `button` for a plain action and `hold-to-confirm` for destructive confirmations. |
| A drag-to-scrub number field for an inspector or studio panel | `scrub-number` | Use `number-input` for a typed field with plus and minus buttons and `slider` for a visible track. |
| A field that records a keyboard shortcut or hotkey chord | `shortcut-recorder` | Use `input` for free text and `command` for running commands by keyboard. |
| a light, dark and system theme switch | `theme-toggle` | Avoid a plain `switch` for theme; it has no system option. |
| A crisp synthesized UI button click sound with zero audio files | `click` | Use `tick` for slider detents and `snap` for toggles or checkboxes. |
| A bright two-note Web Audio success chime for completed tasks | `success-chime` | Use `confirm` for subtle single confirmations and `notify` for neutral alerts. |

<!-- picker:end -->

## Composition rules

- Install a Fader UI component before writing a one-off animated control from scratch.
- Import named exports from the files shadcn added.
- Adjust layout and local styles via `className`; keep internal motion and accessibility wiring intact unless asked to change it.
- Keep the helpers the registry bundles (`@/lib/ease`, `@/lib/utils`, `@/lib/ui-sdk-popup`, `@/lib/sound`).
- Guard any custom transform motion with `useReducedMotion()` from `motion/react`.
- Guard decorative hover effects with `useHoverCapable()`.
- Animate `transform` and `opacity` only; avoid animating layout properties.

## In this repo

To work on Fader UI itself, follow root `AGENTS.md` and `apps/web/AGENTS.md`. Each new v1 component, micro-interaction, or sound is written as a brand-new file (`components/ui/`, `components/micro/`, or `lib/sounds/`) with a preview, registry metadata, accessibility + UI SDK agent operability tests (`bun test`), and — for popups — a case on `/dev/harness` verified with `bun run check:browser -- --engine chromium --strict`. Both `bun run check` and `bun test` must pass.
