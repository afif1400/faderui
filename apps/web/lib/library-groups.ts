import { type ComponentEntry, findCategory } from "@/lib/registry";

/** A shelf of the library: items that do the same job, in the order they are shown. */
export type LibraryGroup = {
  /** Its anchor on the category's page: `/components#forms`. */
  id: string;
  name: string;
  category: string;
  slugs: string[];
};

/**
 * The library sorted by the job each item does, for its pages and the list beside
 * them. A new item goes in one group; `check:registry` fails until it does.
 */
export const LIBRARY_GROUPS: LibraryGroup[] = [
  {
    id: "ai-agents",
    name: "AI agents",
    category: "components",
    slugs: ["agent-status-bar", "agent-confirm", "agent-cursor", "agent-action-log", "agent-permissions"],
  },
  {
    id: "ai-chat",
    name: "AI chat",
    category: "components",
    slugs: [
      "ai-prompt-input", "chat-message", "conversation", "streaming-text", "reasoning-trace", "thinking-indicator",
      "tool-call-card", "tool-approval", "task-plan", "citations", "context-meter", "message-actions",
      "message-branches", "message-queue", "model-selector", "prompt-suggestions", "voice-input",
      "diff-review", "code-block", "terminal", "artifact-split-view",
    ],
  },
  {
    id: "forms",
    name: "Forms",
    category: "components",
    slugs: [
      "button", "switch", "checkbox", "radio", "segmented-control", "toggle", "slider", "select", "combobox",
      "autocomplete", "listbox", "input", "textarea", "field", "label", "number-input", "password-input", "otp-input",
      "token-input", "trigger-menu", "inline-edit", "date-input", "time-input", "date-picker", "calendar",
      "color-picker", "rating", "file-input", "image-cropper", "preferences",
    ],
  },
  {
    id: "overlays",
    name: "Overlays",
    category: "components",
    slugs: ["dialog", "alert-dialog", "drawer", "popover", "hover-card", "tooltip", "menu", "command"],
  },
  {
    id: "navigation",
    name: "Navigation",
    category: "components",
    slugs: ["tabs", "sidebar", "navigation-menu", "menubar", "breadcrumb", "pagination", "stepper", "toolbar", "floating-dock"],
  },
  {
    id: "feedback",
    name: "Feedback",
    category: "components",
    slugs: ["toast", "alert", "notification-stack", "progress", "meter", "spinner", "skeleton", "badge", "empty-state"],
  },
  {
    id: "layout",
    name: "Layout and data",
    category: "components",
    slugs: [
      "accordion", "collapsible", "data-table", "tree", "timeline", "waterfall", "stat-card", "gauge", "avatar",
      "carousel", "card-stack", "expandable-card", "flip-card", "sortable-list", "resizable", "scroll-area", "separator",
    ],
  },
  {
    id: "studio",
    name: "Studio",
    category: "components",
    slugs: [
      "channel-fader", "knob", "xy-pad", "eq-curve", "jog-wheel", "waveform-scrubber", "transport-bar",
      "step-sequencer", "tap-tempo",
    ],
  },
  {
    id: "interactions",
    name: "Interactions",
    category: "micro-interactions",
    slugs: [
      "audio-meter", "bookmark-button", "copy-badge", "copy-button", "diff-slider", "disclosure-chevron",
      "expandable-search", "hold-to-confirm", "like-button", "magnetic-button", "marquee-strip", "morph-button",
      "reaction-pill", "rolling-counter", "save-indicator", "scrub-number", "share-bar", "shortcut-recorder",
      "spotlight-card", "status-dot", "theme-toggle",
    ],
  },
  {
    id: "clicks",
    name: "Clicks",
    category: "sounds",
    slugs: ["click", "sharp-click", "soft-tap", "rim-tap", "key-press", "key-release", "tick"],
  },
  {
    id: "toggles",
    name: "Toggles",
    category: "sounds",
    slugs: ["toggle-on", "toggle-off", "step-up", "step-down", "detent", "notch", "latch", "snap"],
  },
  {
    id: "answers",
    name: "Answers",
    category: "sounds",
    slugs: ["confirm", "success-chime", "notify", "error", "warning", "dismiss", "unlock"],
  },
  {
    id: "movement",
    name: "Movement",
    category: "sounds",
    slugs: ["pick-up", "drop", "pop-in", "pop-out", "slide-in", "whoosh"],
  },
];

/** The groups of one category, in order. */
export function groupsOf(category: string) {
  return LIBRARY_GROUPS.filter((group) => group.category === category);
}

/** A group's items, in its own order. */
export function groupItems(group: LibraryGroup): ComponentEntry[] {
  const items = findCategory(group.category)?.components ?? [];
  return group.slugs.flatMap((slug) => items.find((item) => item.slug === slug) ?? []);
}

/** Names that aren't their slug in capitals. */
const CODE_NAMES: Record<string, string> = { "otp-input": "OTPInput", "xy-pad": "XYPad" };

/** The name a component has in code: `agent-status-bar` is `AgentStatusBar`. */
export function codeName(slug: string) {
  return CODE_NAMES[slug] ?? slug.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase());
}
