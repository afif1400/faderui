// One entry per popup component exercised on the dev-only /dev/harness route.
export type BrowserCase = {
  name: string;
  /** Page path on the dev server. A 404 skips the case, loudly. */
  path: string;
  /** Pane to look inside for the trigger. Omit to use the whole page. */
  scope?: string;
  trigger: string;
  /** The open popup. Looked up in the whole document: it may render outside the scope. */
  popup: string;
  /** Pointer dismissal must finish within exitMs + marginMs. */
  exitMs: number;
  marginMs: number;
  /**
   * "instant": Escape removes the popup at once. "animated": it leaves like a pointer dismissal.
   * "none": Escape does not close it (a disclosure); the Escape step is skipped.
   */
  escape: "instant" | "animated" | "none";
  /** "gate": reopening 60 ms after a pointer dismissal must not drop to 0 or replay the entrance. "report": print the numbers only. */
  reopen: "gate" | "report";
  /** Key pressed to open the popup during the app-close keyboard check. Default: "ArrowDown" */
  openKey?: string;
  /** Pane whose popup the app closes 60 ms after it opens. */
  appClose?: string;
  /** How the trigger opens the popup. */
  openWith?: "click" | "contextmenu" | "type" | "hover";
  /** Element pressed 4 px in from its top-left corner as the outside press. */
  outside?: string;
  /** Neighbouring trigger to hover first for shared tooltip motion. */
  hoverFrom?: string;
};

export const cases: BrowserCase[] = [
  {
    name: "dialog",
    path: "/dev/harness",
    scope: '[data-harness="dialog"] [data-harness-case="interactive"]',
    trigger: "button",
    popup: '[role="dialog"]',
    // DialogBackdrop leaves last on BACKDROP_EXIT_MS (160 ms); allow 3 frames at 60 Hz.
    exitMs: 160,
    marginMs: 50,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="dialog"] [data-harness-case="app-close"]',
  },
  {
    name: "select",
    path: "/dev/harness",
    scope: '[data-harness="select"] [data-harness-case="interactive"]',
    trigger: 'button[role="combobox"]',
    popup: '[role="listbox"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    appClose: '[data-harness="select"] [data-harness-case="app-close"]',
  },
  {
    name: "toast",
    path: "/dev/harness",
    scope: '[data-harness="toast"] [data-harness-case="interactive"]',
    trigger: "button",
    popup: '[data-slot="toast"]',
    outside: '[data-slot="toast-close"]',
    exitMs: 140,
    marginMs: 60,
    escape: "none",
    reopen: "report",
  },
  {
    name: "trigger-menu",
    path: "/dev/harness",
    scope: '[data-harness="trigger-menu"] [data-harness-case="interactive"]',
    trigger: "textarea",
    popup: '[data-slot="trigger-menu-content"]',
    openWith: "type",
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
  },
  {
    name: "drawer",
    path: "/dev/harness",
    scope: '[data-harness="drawer"] [data-harness-case="interactive"]',
    trigger: "button",
    popup: '[data-slot="drawer-content"]',
    exitMs: 360,
    marginMs: 80,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="drawer"] [data-harness-case="app-close"]',
  },
  {
    name: "popover",
    path: "/dev/harness",
    scope: '[data-harness="popover"] [data-harness-case="interactive"]',
    trigger: "button",
    popup: '[data-slot="popover-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="popover"] [data-harness-case="app-close"]',
  },
  {
    name: "tooltip",
    path: "/dev/harness",
    scope: '[data-harness="tooltip"] [data-harness-case="interactive"]',
    trigger: "button",
    popup: '[data-slot="tooltip-content"]',
    openWith: "hover",
    exitMs: 120,
    marginMs: 50,
    escape: "instant",
    reopen: "gate",
  },
  {
    name: "menu",
    path: "/dev/harness",
    scope: '[data-harness="menu"] [data-harness-case="interactive"]',
    trigger: 'button[aria-haspopup="menu"]',
    popup: '[data-slot="menu-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    appClose: '[data-harness="menu"] [data-harness-case="app-close"]',
  },
  {
    name: "navigation-menu",
    path: "/dev/harness",
    scope: '[data-harness="navigation-menu"] [data-harness-case="interactive"]',
    trigger: 'button[data-slot="navigation-menu-trigger"]',
    popup: '[data-slot="navigation-menu-viewport"]:not([hidden])',
    exitMs: 140,
    marginMs: 50,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="navigation-menu"] [data-harness-case="app-close"]',
  },
  {
    name: "date-picker",
    path: "/dev/harness",
    scope: '[data-harness="date-picker"] [data-harness-case="interactive"]',
    trigger: 'button[data-slot="date-picker-trigger"]',
    popup: '[data-slot="date-picker-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="date-picker"] [data-harness-case="app-close"]',
  },
  {
    name: "color-picker",
    path: "/dev/harness",
    scope: '[data-harness="color-picker"] [data-harness-case="interactive"]',
    trigger: "button",
    popup: '[data-slot="popover-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="color-picker"] [data-harness-case="app-close"]',
  },
  {
    name: "autocomplete",
    path: "/dev/harness",
    scope: '[data-harness="autocomplete"] [data-harness-case="interactive"]',
    trigger: 'button[data-slot="autocomplete-trigger"]',
    popup: '[data-slot="autocomplete-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="autocomplete"] [data-harness-case="app-close"]',
  },
  {
    name: "combobox",
    path: "/dev/harness",
    scope: '[data-harness="combobox"] [data-harness-case="interactive"]',
    trigger: 'button[data-slot="combobox-trigger"]',
    popup: '[data-slot="combobox-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
    appClose: '[data-harness="combobox"] [data-harness-case="app-close"]',
  },
  {
    name: "data-table",
    path: "/dev/harness",
    scope: '[data-harness="data-table"] [data-harness-case="interactive"]',
    trigger: 'button[data-slot="popover-trigger"]',
    popup: '[data-slot="popover-content"]',
    exitMs: 140,
    marginMs: 40,
    escape: "instant",
    reopen: "gate",
    openKey: "Enter",
  },
  {
    name: "floating-dock",
    path: "/dev/harness",
    scope: '[data-harness="floating-dock"] [data-harness-case="interactive"]',
    trigger: 'button[data-dock-item="explore"]',
    popup: '[data-slot="tooltip-content"][data-dock-tooltip]',
    openWith: "hover",
    exitMs: 120,
    marginMs: 50,
    escape: "instant",
    reopen: "gate",
  },
];
