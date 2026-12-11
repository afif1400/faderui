# React Native equivalent of UI SDK: research

Date: 2026-12-10. Scope: can `@ui-sdk/*` run on React Native, what RN headless libraries exist, whether anything gives RN apps agent operability, and whether Fader UI should wrap, build, or wait.

> Note: References below to the retired `docs/superpowers/specs/2026-12-05-fader-ui-design.md` reflect the spec at the time of research; those decisions are now superseded by `docs/adr/0001-ui-sdk-only-v1-scope.md` and `docs/adr/0002-react-native-v2-agent-registry.md`.

Paths like `node_modules/@ui-sdk/core/dist/...` are relative to the repo root. Web URLs are the primary source named. GitHub metadata came from `gh repo view` / `gh api` on 2026-12-10. npm metadata came from `npm view` on the same day.

## Summary

- **No RN support in UI SDK.** The shipped docs list React, Vue, Svelte, Solid, Web Components and Angular. The core is built on DOM APIs at runtime. `@ui-sdk/core` will not run on React Native as shipped. Nothing in the docs or the source says RN is planned.
- **RN headless primitives exist, but none is agent-aware.** `rn-primitives` (Radix-style, MIT, active) is the closest equivalent. `react-native-aria` is archived. Gluestack, HeroUI Native and Tamagui are full component kits, not headless behavior layers. Uniwind is a styling layer, not a component layer.
- **No RN runtime registry like `agent.snapshot()` / `agent.act()`.** The closest things are external device drivers (Callstack `agent-device`, `mobile-mcp`) that read the OS accessibility tree from outside the app. Two in-app React-tree MCP tools exist but I only saw them in search results.
- **Recommendation:** (b), but small. Do not wrap `rn-primitives` now, and do not wait for web v1. Keep the RN primitives Fader UI already has in `apps/native/src/primitives`. Add a thin in-app agent registry (our own code, modeled on UI SDK's idea, not its code) and rely on the accessibility labels the native app already has. This goes against the current spec's non-goal ("UI SDK is web only", `docs/superpowers/specs/2026-12-05-fader-ui-design.md:29`), so it needs an owner decision first.

---

## 1. Can `@ui-sdk/core` (and `@ui-sdk/react`) run on React Native?

**Answer: no, not as shipped.** Both packages assume a browser DOM at runtime and have no RN adapter. Static evidence follows. I did not run the packages in a Hermes/RN runtime, so "will not run" is an inference from the code, not a test result.

### 1a. Packaging and declared targets

- Adapter list in the core docs: "Framework adapters render its parts in React, Vue, Svelte, Solid, Web Components and Angular." (`node_modules/@ui-sdk/core/docs/core.md:40`). No RN.
- React docs intro lists the other adapters, none for RN (`node_modules/@ui-sdk/react/docs/introduction.md:5`).
- `@ui-sdk/react` describes itself as "renders ui-sdk's framework-free TypeScript core in React … no portals" (`node_modules/@ui-sdk/react/docs/llms.txt:3`). Its own code uses `createPortal` (see 1c), so that claim is inaccurate. Not important for RN, but worth knowing.
- `@ui-sdk/react` requires `react-dom` `>=19` as a peer (`node_modules/@ui-sdk/react/package.json`, peer block). React Native does not provide `react-dom`, so a bundler without a web shim would fail to resolve the import.
- Fader UI's own spec: "UI SDK popups use the browser top layer" and "UI SDK needs React 19 or newer" (`docs/superpowers/specs/2026-12-05-fader-ui-design.md:177-178`). Also "UI SDK is web only" (line 29).
- Version: `@ui-sdk/core` and `@ui-sdk/react` are `0.1.0-beta.24` (both `package.json`). Beta. The repo is `vercel-labs/ui`, Apache-2.0, pushed 2026-12-10 (`gh repo view vercel-labs/ui`).

### 1b. Top-level DOM coupling in the runtime (`dist/**/*.js`, excluding `.d.ts`)

Counts from `grep -rE` over `core/dist` and `react/dist` (397 + 85 JS files). "Files" is files with at least one match.

| Pattern | Files | Matches |
|---|---|---|
| `window.` | 9 | 22 |
| `document.` | 40 | 66 |
| `HTMLElement` | 19 | 23 |
| `getComputedStyle` | 36 | 51 |
| `addEventListener` | 54 | 125 |
| `querySelector` | 38 | 63 |
| `aria-` | 120 | 726 |
| `role` | 87 | 327 |
| `requestAnimationFrame` | 32 | 43 |
| `MutationObserver` | 32 | 51 |
| `ResizeObserver` | 17 | 24 |
| `getBoundingClientRect` | 44 | 85 |
| `KeyboardEvent` / `PointerEvent` | 4 / 3 | 31 / 12 |
| `localStorage` / `matchMedia` | 3 / 6 | 5 / 9 |

Those counts are from `core/dist` and `react/dist` as a whole, not from one file. The most important are below.

### 1c. Specific call sites

- **Environment detection.** `node_modules/@ui-sdk/core/dist/foundation/platform/env.js:2-3` defines `isBrowser = typeof window !== "undefined" && typeof document !== "undefined"`. Lines 4-14 use `navigator.platform`, `navigator.userAgent`, and `getComputedStyle` for `isIOS`, `isAndroid`, `isRTL`. This module is imported by many core modules, for example `core/dist/foundation/popups/popup.js`, `core/dist/foundation/storage/storage.js`, `core/dist/foundation/preferences/color-scheme.js`.
- **Agent snapshot and act (the feature in question).** `node_modules/@ui-sdk/core/dist/page/agent/agent.js`:
  - `:64-66`: `frames()` checks `document.hidden` and calls `requestAnimationFrame`. It is called by the act path at `:976`, `:985`, `:1152`, `:1154`, `:1161`. Without `document`, `act` throws `ReferenceError` on the first wait.
  - `:147`: `part.el.matches(":disabled")` and `getAttribute("aria-disabled")`.
  - `:208`: `el.closest("[hidden]")` and `getComputedStyle(el).display`.
  - `:254-261`: `querySelectorAll("button, [role=button], [role^=menuitem]")`, `el.checkVisibility?.(...)`, `el.closest("[inert], [data-agent-hidden]")`.
  - `:1609`: `part.el instanceof HTMLInputElement || … HTMLTextAreaElement`.
  - `:2448`: `globalThis.document?.modelContext` is the only way tools are published (WebMCP). Optional chaining means this line does not crash without a DOM, but nothing gets registered.
  - `page/observe/marks.js:36`: `child instanceof Element`, `child.matches(…)`, `hasAttribute`.
  - The `snapshot()` and `act()` shape, actions, refs and permissions are documented in `node_modules/@ui-sdk/core/docs/agents.md` (e.g. snapshot at `:437-461`, `registerTools` at `:1621`). The docs say it reads "the components on the page" from the rendered page. Its data model is DOM elements.
- **Focus management.** `node_modules/@ui-sdk/core/dist/foundation/forms/control.js:20-31` uses `HTMLInputElement`, `HTMLButtonElement`, `querySelector(...)`, and `control.focus()`. `node_modules/@ui-sdk/core/dist/foundation/disclosure/disclosure.js:46-52` calls `el.focus({ preventScroll: true })` after checking `typeof document !== "undefined"`. RN views have no `focus()` equivalent that behaves like DOM focus; RN uses `AccessibilityInfo` and `accessibilityFocus`, not `el.focus`.
- **Portals and popups.** `node_modules/@ui-sdk/react/dist/number-input.js:175` uses `createPortal(cursor, document.body)`. `node_modules/@ui-sdk/react/dist/popup.js:66` uses `next instanceof HTMLElement`. `node_modules/@ui-sdk/react/dist/preferences.js:20` writes `document.documentElement.setAttribute`.
- **React DOM imports in the React adapter.** `react-dom` is imported from `react/dist/popup.js`, `react/dist/token-input.js`, `react/dist/number-input.js`, `react/dist/navigation-menu.js`. The adapter otherwise imports only `react`.

### 1d. What is portable

- The pure-JS parts (primitive definitions, store, kernel logic that does not touch `el`) are not obviously DOM-bound. I did not check them one by one, so I cannot say which are safe.
- The React adapter's `render-element.js` only uses React and its merge logic. The DOM-dependent parts are the four `react-dom` files above and `document`/`HTMLElement` references in the kernel.
- Conclusion: a port would be a new adapter over a new platform layer (focus, layout measuring, portals, a11y announcements, animation presence via `getAnimations`). That is not a small change, and it would be a fork of the behavior layer, not a thin adapter.

---

## 2. What exists for RN headless primitives today

All data below is from primary sources: GitHub metadata via `gh repo view`, npm metadata via `npm view`, and repo files via `gh api`. Star counts and dates are from 2026-12-10.

| Library | Repo / npm | License | Last push / state | Primitives | a11y | Animation | Notes |
|---|---|---|---|---|---|---|---|
| **rn-primitives** (roninoss) | `github.com/roninoss/rn-primitives`; npm `@rn-primitives/*` (accordion 1.5.2, slot 1.5.2) | MIT | pushed 2026-08-08; 947 stars; not archived | 26 in the README "Core" list (accordion, alert-dialog, aspect-ratio, avatar, checkbox, collapsible, context-menu, dialog, dropdown-menu, hover-card, label, menubar, navigation-menu, popover, progress, radio-group, select, separator, slider, switch, table, tabs, toast, toggle, toggle-group, toolbar, tooltip). Plus shared hooks, portal, slot, types, utils. | Uses `role` and `accessibilityState` on RN (`packages/accordion/src/accordion.tsx`: `role='button'`, `accessibilityState={…}`, `aria-expanded`, `role='region'`). Repo-wide code search: 21 hits for `accessibilityState` (`accessibilityRole` was 0; the search was not limited to `packages/`). | Not tied to Reanimated. No `reanimated` import in `packages/` (search returned 0 under `path:packages`). Reanimated is only in `apps/` demos. | Each primitive has `.tsx` (native) and `.web.tsx` (Radix-backed). `accordion.web.tsx` imports `@radix-ui/react-accordion`. Peers: `react`, `react-native`, `react-native-web`. |
| **React Native Reusables** (founded-labs, formerly mrzachnugent) | `github.com/founded-labs/react-native-reusables` (`mrzachnugent/...` redirects here) | MIT | pushed 2026-11-17; 8,754 stars | shadcn-style components, built on rn-primitives | inherits rn-primitives | NativeWind/Uniwind styling; Reanimated in component code (58 matches via code search) | This is a copy-paste component set, not a headless layer. Repo description: "Bringing shadcn/ui to React Native." |
| **react-native-aria** (GeekyAnts) | `github.com/GeekyAnts/react-native-aria`; npm `react-native-aria` 0.2.3 | MIT | **archived**; pushed 2023-12-11; npm modified 2022-05-14 | Hooks for React Aria-style components (`@react-native-aria/*`) | Hooks return RN accessibility props | None | Do not adopt. Archived. |
| **Gluestack UI** | `github.com/gluestack/gluestack-ui`; npm `@gluestack-ui/core` 5.0.16 | not listed in GitHub API | pushed 2026-12-01; 5,382 stars | Full copy-paste kit | Core deps include `@react-aria/menu`, `focus`, `label`, `radio`, `utils`, `slider`, `switch`, `checkbox`, `overlays`, `selection`, `interactions`, `visually-hidden` (`npm view @gluestack-ui/core dependencies`) | `react-native-svg` peer; Reanimated in code (208 code hits) | Uses Adobe React Aria hooks, which target the DOM, with `react-native-web` as a peer. It is a kit, not a headless behavior layer. |
| **HeroUI Native** | `github.com/heroui-inc/heroui-native`; npm `heroui-native` 1.1.2 | Apache-2.0 | pushed 2026-12-09; 3,734 stars | 43 folders in `src/components/` (accordion, alert, avatar, bottom-sheet, button, card, checkbox, chip, dialog, input, menu, popover, select, slider, switch, tabs, toast, and more; some are helpers) | Not measured in depth | `react-native-reanimated` **4.7.1** as a dependency and `^4.1.1` as a peer (`package.json`) | Built on Uniwind and Tailwind v4. Requires `react >= 19`, `react-native >= 0.81`. Styled kit, not headless. |
| **Tamagui** | `github.com/tamagui/tamagui` | MIT | pushed 2026-12-07; 14,336 stars | Styling compiler plus a UI kit | Not checked in depth | Peer `react >= 19`, `react-native-safe-area-context` | Styling system first; I did not confirm a headless primitive set. |
| **Uniwind** | `github.com/uni-stack/uniwind`; npm `uniwind` 1.14.1 | (not checked) | pushed 2026-12-10; 1,761 stars | Not a component library | — | — | Tailwind bindings for RN. Styling only. Peers: `react >= 19`, `react-native >= 0.81`, `tailwindcss >= 4`, `metro`. |
| **React Native Reanimated** | `github.com/software-mansion/react-native-reanimated`; npm 4.8.1 | MIT | pushed 2026-12-09; 11,134 stars | Animation library | — | the animation layer | Latest on npm is 4.8.1 (`npm view react-native-reanimated version`). `apps/native/example/package.json:24` pins 4.7.1. |

Not checked in this pass (no primary source seen): Ark UI, Radix-based RN forks other than rn-primitives, Expo UI, and any 2025/2026 RN headless library beyond those above. The WebSearch for "RN headless 2026" returned only the libraries above and some blog/aggregator pages, which I did not use as evidence.

**Comparison notes.**

- **Primitive count:** rn-primitives is the only one with a true headless primitive set (26 components, a11y props). HeroUI Native has the most components, but they are styled.
- **a11y:** rn-primitives and HeroUI Native set RN a11y props directly. react-native-aria (archived) did the same. Gluestack is a styled layer over react-aria hooks.
- **Reanimated compatibility:** every maintained option that animates uses Reanimated. rn-primitives keeps animation out of the library and leaves it to the consumer, which is the most flexible fit for a motion-first library.
- **Maintenance:** rn-primitives pushed 2026-08-08, so it is 4 months since last push at the research date. That is the one to watch. Gluestack, HeroUI Native, Uniwind and React Native Reusables are all active.

### Fader UI's own native code, for comparison

- `apps/native/` has 41 component folders in `src/components/`, 13 files in `src/primitives/`, 282 `accessibility*` props across `src/` (`grep -rE` over `*.tsx`), 55 files that reference reduced motion, and 66 files that import Reanimated.
- Its dependency set is Expo, React Native 0.88.1, React 19.3.0, Reanimated 4.7.1, Gesture Handler ~3.3.0, Uniwind ^1.12.2 (`apps/native/example/package.json:9-31`).
- `apps/native/AGENTS.md` says: "Style components with semantic Uniwind tokens, animate with Reanimated, and handle gestures with Gesture Handler. Honor the system reduced-motion setting." and "Build accessibility into every component."
- `apps/native/src` has no `@ui-sdk` imports (grep returned 0).

---

## 3. Anything that gives RN runtime agent operability (like `agent.snapshot()` / `agent.act()`)?

**Answer: nothing equivalent exists in an in-app, component-registry form that I could find.** What exists is different in kind.

### External device drivers (read the OS accessibility tree)

- **Callstack `agent-device`.** `github.com/callstack/agent-device`, MIT, pushed 2026-12-10, 5,684 stars. From its README: "a CLI, built-in MCP server, and typed Node.js API to control mobile, web, TV, and desktop apps on devices and simulators" (`gh api repos/callstack/agent-device/readme`). It "read[s] token-efficient accessibility snapshots instead of reasoning over screenshots alone, act[s] through refs and selectors." Its snapshots "come from the app's accessibility tree, so clear labels, roles, and test IDs make agent runs more reliable" (same README). It supports React Native and Expo. It runs `agent-device mcp` as a stdio MCP server. The lineage is close to UI SDK's snapshot/act, but driven from outside the app with the OS accessibility API, not from an in-app registry.
- **`mobile-mcp` (mobile-next).** `github.com/mobile-next/mobile-mcp`, Apache-2.0, pushed 2026-12-09, 11,249 stars. Description: "MCP server for simulators, emulators and real devices." I did not read its tool list, so I cannot say whether it exposes an accessibility snapshot.

### In-app React-tree introspection (seen only in search results, not verified)

- `rn-devtools-hub` (npm), `react-native-mcp` (ohah), `react-native-ai-devtools` (npm), and Ceraph. Per their listings, they read the React Fiber tree or the runtime and expose a component tree over MCP. I did not open their source or READMEs, so I have no verified claim about their maintenance or action model. Treat them as leads.

### What this means for Fader UI

- A UI SDK-style snapshot/act for RN would be a new piece. It needs a per-component registration API (label, role, state, actions with permission hooks) and a bridge. Nothing to adopt off the shelf, based on what I found.
- The closest cheap path is to let `agent-device` drive the native example app and rely on the accessibility work already in `apps/native` (282 props). That gives agent operability from outside, with no in-app code. Whether that is "agent-operable" in the spec's sense is an owner decision.

---

## 4. Build vs. use recommendation

Options from the brief:

**(a) Wrap `rn-primitives` and add a lightweight agent-control and motion layer.**
- Pro: a maintained, MIT, Radix-style set of 26 headless primitives with RN a11y props. Saves the behavior work for menus, dialogs, tabs and so on.
- Con: `apps/native` already has its own 41 component folders on Reanimated and Uniwind. Adopting rn-primitives means a second, parallel primitive layer or a migration. The `CLAUDE.md` rule says: "Don't … add another component library unless I ask." That is in the global `~/.claude/CLAUDE.md`, under UI. It applies here.
- Con: rn-primitives' last push was 2026-08-08. Its web side depends on Radix. That is a small risk, not a blocker.
- Con: the agent layer would still be our code. Wrapping gives no agent operability by itself.

**(b) Build our own RN agent SDK and headless layer from scratch.**
- Pro: fits the existing `apps/native` components. Agent operability is the differentiator the spec names ("Agent-first", `docs/superpowers/specs/2026-12-05-fader-ui-design.md:10`).
- Con: building a full headless layer from scratch duplicates rn-primitives. Not worth it.
- Recommended **in a narrow form**: our own small in-app registry, not a headless library. Each interactive `apps/native` component registers its label, role, state and actions. A dev-only bridge exposes `snapshot` / `act`, modelled on UI SDK's documented shape (`node_modules/@ui-sdk/core/docs/agents.md`), but none of its DOM code.
- Estimate (not measured): a registry plus bridge covering about 10 interactive components is roughly one to two weeks of work. This is my estimate. It needs a spike to confirm.

**(c) Wait until web v1 ships.**
- Not recommended. UI SDK has no RN adapter in its docs, no RN work in its public repo that I found, and no roadmap item (search for "ui-sdk React Native" returned nothing relevant). Waiting has no end date from the upstream side. Also, the spec already says RN growth "has no dependency on UI SDK" (`docs/superpowers/specs/2026-12-05-fader-ui-design.md:169`), so web v1 does not unblock RN.

**Recommendation: (b), narrowed.**
1. Keep `apps/native`'s primitives and Reanimated/Uniwind stack. Do not add rn-primitives now. Revisit only if the owner accepts a second component library.
2. Build a small in-app agent registry in `apps/native/src`, after the owner approves moving RN into agent scope. Today the spec says "UI SDK is web only" as a non-goal (`docs/superpowers/specs/2026-12-05-fader-ui-design.md:29`). Changing that is an owner decision. I did not change any file.
3. For a quick, no-code agent path, spike `agent-device` against the `apps/native/example` app (it reads the accessibility tree, which is already well labeled). Measure how many interactive elements it finds and whether `act` works on them.
4. Do not wait for web v1.

### What I did not verify

- Whether `@ui-sdk/core`'s pure-JS parts can run in Hermes. Needs a runtime test. Not done.
- The internals and maintenance of `rn-devtools-hub`, `react-native-mcp`, and `react-native-ai-devtools`. Search results only.
- Tamagui's and Uniwind's full primitive sets and licenses (Uniwind's license was not fetched).
- Any 2025/2026 RN headless library not named above. The search did not turn up a primary-source candidate.
- GitHub code search hit limits partway through (rate limit at about 07:11 UTC). Counts marked "code search" are from before the limit, or are approximate.

## Sources

Local:
- `node_modules/@ui-sdk/core/package.json`, `node_modules/@ui-sdk/react/package.json`
- `node_modules/@ui-sdk/core/docs/core.md:40`
- `node_modules/@ui-sdk/core/docs/agents.md` (lines cited above)
- `node_modules/@ui-sdk/core/dist/foundation/platform/env.js:2-14`
- `node_modules/@ui-sdk/core/dist/page/agent/agent.js:64-66, 147, 208, 254-261, 976-1161, 1609, 2448`
- `node_modules/@ui-sdk/core/dist/page/observe/marks.js:36`
- `node_modules/@ui-sdk/core/dist/foundation/forms/control.js:20-31`
- `node_modules/@ui-sdk/core/dist/foundation/disclosure/disclosure.js:46-52`
- `node_modules/@ui-sdk/react/docs/introduction.md:5`, `node_modules/@ui-sdk/react/docs/llms.txt:3`
- `node_modules/@ui-sdk/react/dist/number-input.js:175`, `popup.js:66`, `preferences.js:20`
- `docs/superpowers/specs/2026-12-05-fader-ui-design.md:10, 21, 29, 169, 176-178`
- `apps/native/AGENTS.md`, `apps/native/example/package.json:9-31`
- `~/.claude/CLAUDE.md` (UI section: do not add another component library unless asked)

Web and registry:
- `https://github.com/roninoss/rn-primitives` (via `gh repo view`, `gh api repos/roninoss/rn-primitives/readme`, `packages/accordion/src/accordion.tsx`, `packages/accordion/src/accordion.web.tsx`, `packages/accordion/package.json`)
- `https://github.com/founded-labs/react-native-reusables` (`gh repo view`)
- `https://github.com/GeekyAnts/react-native-aria` (`gh repo view`: archived, pushed 2023-12-11)
- `https://github.com/gluestack/gluestack-ui` (`gh repo view`; `npm view @gluestack-ui/core dependencies peerDependencies`)
- `https://github.com/heroui-inc/heroui-native` (`gh repo view`; `gh api repos/heroui-inc/heroui-native/contents/package.json`: lines 102, 119; `gh api repos/heroui-inc/heroui-native/contents/src/components`)
- `https://github.com/tamagui/tamagui` (`gh repo view`)
- `https://github.com/uni-stack/uniwind` (`gh repo view`); `npm view uniwind`
- `https://github.com/software-mansion/react-native-reanimated` (`gh repo view`; `npm view react-native-reanimated version`)
- `https://github.com/callstack/agent-device` (`gh repo view`; `gh api repos/callstack/agent-device/readme`)
- `https://github.com/mobile-next/mobile-mcp` (`gh repo view`)
- `https://github.com/vercel-labs/ui` (`gh repo view`)
- `npm view @rn-primitives/accordion`, `npm view react-native-aria`, `npm view heroui-native`, `npm view tamagui`
- WebSearch results (not used as evidence beyond leads): `rn-devtools-hub`, `react-native-mcp` (ohah), `react-native-ai-devtools`, Ceraph.
