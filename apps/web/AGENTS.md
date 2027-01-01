# Fader UI web - agent guide

An animated, agent-operable React component library and its documentation site, shipped as copy-paste source through shadcn-compatible registry endpoints. Built with React 19 on TanStack Start (Vite), styled with Tailwind CSS 4, backed by `@ui-sdk/react`, animated via Motion (`motion/react`) v12, synthesized with Web Audio, and localized with `use-intl`, using strict TypeScript, Bun, and Biome. Designed for static asset hosting on Cloudflare Workers. Nothing is deployed yet, so the code points at `http://localhost:3000` until a domain is configured. Repository-wide policies live in the root `AGENTS.md`.

## Commands

```bash
bun install             # at the repository root (one workspace lockfile)
bun run dev             # local site (vite dev, port 3000)
bun run typecheck       # tsc for the site and for worker/
bun run lint            # biome
bun run check:registry  # every registry item can publish its files and docs
bun run check:messages  # i18n registration, ICU syntax, and library label checks
bun run check           # typecheck, lint, registry, and message validation
bun test                # accessibility, agent operability, and motion token tests
bun run check:browser   # popup motion on /dev/harness; starts its own dev server (see Testing policy)
bun run build           # prerender every page + static files into dist/client
bun run preview         # serve dist/client with the Worker (wrangler dev)
```

Use `typecheck` and `lint` for fast local checks. Never launch the dev server or execute `bun run build` unless explicitly asked or preparing a pull request. Under `vite dev`, plain requests (like `curl` without navigation headers) to URLs that share a path with source directories (`/components/...`, `/lib/...`) return the raw module instead of HTML; pass browser navigation headers (`Accept: text/html`, `Sec-Fetch-Dest: document`) or test in a browser.

## How the site is built and served

Every page is statically generated; no page runs server code per visitor request.

- `bun run build` runs three stages in order: `scripts/list-pages.ts` collects every route from `lib/sitemap.ts` into `.build/pages.json`, `vite build` prerenders each route via TanStack Start in Node into `dist/client/<path>.html`, and `scripts/build-static.ts` emits the remaining static outputs (registry payloads, Markdown mirrors, `llms.txt`, `llms-full.txt`, `/llms/*.txt`, RSS, `sitemap.xml`, `robots.txt`, `registry.json`, `/{slug}.json` directory files, `theme.css`, social card PNGs, `_redirects`, and `_headers`).
- Pages load data through **static server functions** (`createServerFn` paired with `staticFunctionMiddleware`). These execute during the build, inline their output into the prerendered HTML, and serve client-side transitions from static JSON under `/__tsr/staticServerFnCache/`. Keep repository reads, Shiki highlighting (`lib/highlight.ts`), prop extraction, and SEO-only translation lookups inside server function handlers so React components stay synchronous and render identically on server and client.
- Cloudflare serves `dist/client` directly as static assets (`wrangler.jsonc`) without waking the Worker. Only `run_worker_first` routes execute `worker/index.ts`: `/r` and `/r/*` (serving prebuilt bodies and headers from `dist/client/__worker/`), plus `/api/*` (`/api/github-stars` and `/api/og?…`). Preserve this split: per-request Worker execution incurs cost on every page view. The header fetches star counts from `/github-stars.json`, generated at build time.
- Pages reference component source by content hash rather than embedding raw code in page loaders. Server-only `lib/source-bundle.ts` maps registry files to `SourceRef` records, and the static `getSourceFile({ hash })` function (`lib/source-file-fn.ts`) highlights a single file so each unique file produces one shared JSON artifact across all pages.
- Define redirects in `lib/redirects.ts` using Cloudflare `_redirects` format. Unmatched routes fall back to the prerendered `404.html`.
- Agent discovery endpoints are static as well. Every page advertises a Markdown counterpart (`<path>.md`, or `/index.md` for the home page, mirroring `llms.txt`) via `rel="alternate" type="text/markdown"`. List and general site pages generate their Markdown in `lib/page-markdown.ts`. `scripts/build-static.ts` emits `/.well-known/api-catalog` (RFC 9727), `/.well-known/agent-skills/index.json` (indexing `skills/faderui` with its digest), and the home page's `Link` header. `components/app/chrome/webmcp-tools.tsx` exposes the read-only WebMCP tools defined in `lib/webmcp.ts` (`search_components`, `get_component_docs`, `get_install_command`, `read_page`) whenever `document.modelContext` exists in the browser.

## Testing policy

Three agreed test seams cover the library:

1. **Accessibility and agent operability (`bun test`):**
   - Put tests in targeted `tests/*.a11y.test.tsx` files wired through `tests/setup.ts`.
   - Exercise real accessible states (keyboard focus, ARIA roles/names, open overlays, `jest-axe`) AND UI SDK agent operability via `createAgent()` (`snapshot()` and `act()`, including refused-state checks where applicable).
   - `tests/agent-coverage.test.tsx` enforces that every interactive registry component appears in the `createAgent()` snapshot.
   - `tests/motion-tokens.test.ts` verifies spring-to-CSS token math in `lib/ease.ts` and `lib/motion-css.ts` and parity with `src/styles/globals.css` and the `theme` registry item.
   - Do not add general unit, snapshot, style, or brittle timing tests unless asked directly.
2. **Lightweight dev-only browser harness (`bun run check:browser`):**
   - Drives real browser popup motion against the single development-only harness route `/dev/harness` (`src/routes/dev/harness.tsx` and `src/routes/-pages/dev-harness.tsx`, returning `notFound()` outside `import.meta.env.DEV` and excluded from public nav and sitemap).
   - Cases live in `scripts/browser-check.cases.ts` (each mounting under a `data-harness="<case>"` section on `/dev/harness`).
   - CI runs `bun run check:browser -- --engine chromium --strict` to stay fast and lightweight. Locally you can also pass `--engine webkit` or `--engine firefox` and `--only <case>` (one-time setup: `bunx playwright install chromium webkit firefox`).
   - `bun test` runs in `happy-dom` with reduced motion forced and no layout engine, so drag/layout controls (sliders, resizable panes, scroll areas, carousels, cropper, color picker, drawers, waterfall) need browser-harness cases or recorded manual browser checks.
3. **Manual verification:**
   - Manually check modified interactions and visuals in a browser: keyboard focus and navigation, touch input where relevant, responsive layouts, Speed fader response, and reduced motion. Summarize what you verified and any gaps in your report.

Run `bun run check` and `bun test` before every commit.

## Layout

- `components/ui/` — v1 UI SDK-backed animated components (one canonical install slug per component; brand-new files written from `@ui-sdk/react` docs and Fader UI's Motion language per `docs/adr/0003-origin-credit-and-pro-plumbing.md`).
- `components/micro/` — v1 curated micro-interactions (brand-new files).
- `lib/sounds/` — v1 zero-dependency Web Audio engine and curated tactile Sound presets.
- `components/previews/` — live demos per registry item, registered in `components/previews/index.tsx`. If a preview relies on internal demo helpers, point `usageFile` to a clean standalone example so the Usage tab remains copyable.
- `components/previews/cells/` — the small version of each component for the library's pages, registered in its `index.tsx`: one thing the component does, at the size it has in an app.
- `components/app/` — site chrome (header, hero, docs frame, Theme Studio, Playground) built on Fader UI's v1 `components/ui/` and `components/micro/`. Not part of the library and never imported by `lib/` or library components.
- `lib/registry.ts` — the catalog covering the three v1 top-level sections (`components` at `/components/<slug>`, `micro-interactions` at `/micro-interactions/<slug>`, `sounds` at `/sounds/<slug>`). `TOP_LEVEL_CATEGORIES` lives in `lib/component-paths.ts`. `lib/registry-server.ts` resolves `@/` and relative imports recursively to package every dependency into a registry item.
- `src/routes/_site/` — all public site pages under a pathless `_site` layout so URLs stay prefix-free. Keep route files minimal (`loader` -> static server fn, `head` -> `metadataToHead`, `component`), placing larger loaders and views under `src/routes/-pages/`.
- `src/routes/dev/harness.tsx` — single dev-only browser check harness route (`/dev/harness`).
- `messages/en/<area>.json` — site copy split into one JSON file per `use-intl` namespace and registered in `i18n/messages.ts`. `bun run check:messages` verifies registration, ICU syntax, and rejects hardcoded English in accessible-name attributes under `components/ui/` and `components/micro/`.
- `/r/*` — static shadcn-compatible registry endpoints emitted by `scripts/build-static.ts` via `lib/registry-server.ts` and served through the Worker. Treat `/r/{name}.json` and install slugs as public contract once published.
- `lib/ease.ts` — shared Motion language tokens.
- `scripts/check-registry.ts` — validates catalog integrity, metadata, JSDoc prop docs, skill picker sync, redirects, and usage snippet isolation.

## Site pages

Every page is one sheet: the name first, the real thing beside it, a hairline between rows. No box inside a box, no small label above a heading, few words. Orange marks only what the AI changed.

The first screen of the home page is the exception: a desk of components, each on its own card (`components/app/landing/home/`). A `Piece` shows the small version from `components/previews/cells`. The look reaches the pieces through CSS variables alone, so a change never renders them again. Keep it that way: a piece that gets new props before it has hydrated is thrown away and drawn anew.

- Build a page from the parts that exist: `PageTitle` (`components/app/page-title.tsx`) for its top, `DocPage` and `DocRows` (`components/app/docs/doc-page.tsx`) for a guide, `SheetRow` for a labelled row, `Sheet` (`components/app/library/gallery.tsx`) for a grid of small versions.
- `SiteFrame` puts the list beside a page: `library-list.tsx` for the library, `docs-list.tsx` for the docs. A new docs page goes in `docs-list.tsx`.
- Install commands and copy buttons for library items follow the package manager the visitor picked (`lib/package-manager.ts`). Guides write `npx`.

## Finding and adding components

`lib/registry.ts` is the sole catalog of public items; never duplicate the list in docs.

- A new item needs its place on the library's pages, and `check:registry` fails until it has one: its slug in one group of `lib/library-groups.ts`, and its small version in `components/previews/cells/` (`still: true` when a press should open its page). A sound is drawn from its own audio instead: run `bun scripts/sound-waves.ts` after you add or change one.
- One canonical install slug per component: extra visual variants ship as props and examples on the same page, not split variant routes.
- Every v1 component, micro-interaction, and sound must be written as a brand-new file (never an edited copy of an upstream file) per `docs/adr/0003-origin-credit-and-pro-plumbing.md`.
- Prefer existing shared utilities:
  - Motion tokens: `lib/ease.ts` and `lib/motion-css.ts`.
  - Popup motion & presence: `PANEL_CLASS` and `usePanelMotion` in `lib/ui-sdk-popup.ts`.
  - Hover capability: `useHoverCapable()` in `lib/hooks/use-hover-capable.ts`.
  - Localization: `useMessages` and `LocaleProvider` in `lib/i18n.tsx`. Export English defaults as `<name>Messages` and accept `labels?: Partial<...>`.
  - Sound: `useSound` and `SoundProvider` in `lib/sound.tsx` backed by `lib/audio-context.ts` and `lib/sounds/`.
  - Site chrome: `components/app/docs/copy-button.tsx`, `components/app/docs/code-block.tsx`, `components/app/press-link.tsx`.

## Motion conventions

- Import motion tokens from `lib/ease.ts`: `EASE_OUT`, `EASE_OUT_CSS`, `EASE_IN` (falling motion only), `EASE_IN_OUT`, `EASE_DRAWER`, `SPRING_PRESS`, `SPRING_SWAP`, `SPRING_PANEL`, `SPRING_LAYOUT`, `SPRING_MORPH`, `SPRING_MOUSE`, and `SPRING_GLIDE`. Do not inline `cubic-bezier` values or ad-hoc spring objects without a named local constant and explanatory comment.
- Guard transform animations with `useReducedMotion()` (from `motion/react`). Under reduced motion, retain opacity and color shifts while stripping spatial movement.
- Guard decorative hover motion with `useHoverCapable()` to prevent sticky hover states on touch devices.
- Animate `transform` and `opacity` only; never layout properties. Keep blur <= 10px. Exits faster than entrances. Keep standard UI transitions below ~300ms and press feedback around 100-160ms.
- Respect the Speed fader (`lib/motion-speed.ts`) so visitors can slow down any demo and study the inner detail.
- Unmount closed overlays cleanly (via UI SDK presence or `AnimatePresence`). Gate exiting overlay interactions immediately (`inert` / `PresenceGate`) so exiting panels never trap clicks or focus. Keep backdrops and dialogs as sibling top-level layers so iOS Safari fixed positioning does not break inside scrollers.

## Control shape and size

Controls that sit side by side must match. Every control is a full pill or a circle, on one height scale; the base Button (`SIZE_CLASSES` in `components/ui/button.tsx`) is the reference. Use plain Tailwind classes (`rounded-full`, `rounded-2xl`), not new tokens or custom properties.

| Size | Height | Icon-only | Shape | Text starts at least | Text button padding and type |
| --- | --- | --- | --- | --- | --- |
| `sm` | 32 px (`h-8`) | `size-8` | `rounded-full` | 14 px from the edge | `px-3.5 text-xs` |
| `md`, the default | 36 px (`h-9`) | `size-9` | `rounded-full` | 16 px from the edge | `px-4 text-sm` |
| `lg` | 44 px (`h-11`) | `size-11` | `rounded-full` | 20 px from the edge | `px-5 text-sm` |

- **Pills.** Every control a person presses or types one line into is `rounded-full` at every size: buttons with a label, toggles, triggers, single-line inputs and fields, chips and badges. A control with no `size` prop is `md`.
- **Circles.** Icon-only controls are square on the scale and `rounded-full`, so they render as circles.
- **Trays.** A tray that holds pills (a segmented control, a toggle group, an action bar such as the open Share Bar) is a pill too, and the items inside it are pills.
- **Small parts** inside a component (a 24 to 28 px close or clear button, a small action) are `rounded-full`. They are not on the height scale.
- **Round by nature.** Switches, radios, slider thumbs and tracks, progress and meter tracks, avatars, status dots, scrollbar thumbs and pagination dots are `rounded-full` too.
- **Not pills:**
  - A field that can grow past one line (a text area, a field that wraps its content onto more lines) is `rounded-2xl` (16 px), close to the 18 px curve of a 36 px pill. A field that is a pill on one line and can wrap either changes to `rounded-2xl` when it wraps or is always `rounded-2xl`; say which in a code comment.
  - Cells that form a grid or a row of equal boxes (keycaps, calendar days, OTP slots, colour swatches) keep their own radius.
  - Rows inside a menu or list keep their own radius.
  - Containers keep theirs: panels in the page are `rounded-xl` (12 px); floating popups, dialogs and cards are `rounded-2xl` (16 px).
  - Checkboxes stay rounded squares.
- **Content clears the curve.** Text in a pill starts at least the distance in the table from the edge. An icon or small button that would sit in the curve moves in so the curve does not clip or crowd it. Fills, ripples and progress layers inside a control are clipped to the pill, with `overflow-hidden` on the control or on a layer that takes `rounded-[inherit]`.
- **Touch.** A field a person types into adds `pointer-coarse:text-base`: iOS Safari zooms the page into a focused field whose text is under 16 px. A control smaller than 24 px gets a wider, unseen target for fingers, `any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2`, which must stop short of the next control.
- 40 px (`h-10`) and 48 px (`h-12`) are not on the scale. Use 36 px unless the size has a real functional reason.
- If the rule would break what a component is, keep the component working, take the option closest to the rule, and say why in one code comment. The owner decides exceptions.

## Finish

A thing a person presses stands up from the page, and so does the selected item of a set; everything else lies flat. The light and shadow come from `lib/material.ts`, which never sets a size or a corner.

- `CHIP`: a neutral button, trigger or pill. `LIT` is the same light without the border and colour, for a part that has its own. `LIT_SHADOW` is the shadow and the lit edge alone, for a part whose background image is taken, or one with red text on a pale red, where more light would drop the contrast under 4.5.
- `SELECTED`: the chosen item of a set that shares a grey tray, as in Segmented Control, Tabs and Floating Dock. It is lighter than its tray in both themes. Coloured text on it must keep a contrast of 4.5 in dark, where it is a mid grey.
- `KEY`: the one main action, on the primary or accent colour, and a chosen item filled with that colour: the current page in Pagination, a Toggle that is on. `KEY_RED`: a filled red action. Its light ends above the label, because white text on red must keep a contrast of 4.5.
- `RAISED`: a card that waits for an answer. `WELL`: a tray of data, or a card that has been answered.
- Flat on purpose: text fields, badges, checkboxes, rows in a list, calendar days, the trigger of an open menu, and a `ghost` toggle that is on, as in a Toolbar.
- The light lies over the part's own colour, so hover colours and an app's own `bg-*` classes still work. Do not put the colour in the gradient.
- Each layer is one class without a `dark:` twin; the values for light and dark sit in `--mat-*`. So `shadow-none` and `bg-none` turn a layer off in both themes, and `bg-transparent` on the part itself turns off both layers. To give one part a different shadow, set `--mat-shadow` after the material, as `agent-confirm.tsx` does. A `dark:shadow-*` or `dark:bg-*` in a material would stay behind when an app turns the part flat.

## Code conventions

- Named exports only. Every component accepts `className` merged via `cn()` from `lib/utils`. Interactive components are `"use client"`.
- Library components must localize every visible and assistive string (`aria-label`, `title`, `placeholder`, `aria-valuetext`, `aria-roledescription`, screen-reader announcements) via `useMessages` (`lib/i18n.tsx`). `bun run check:messages` enforces this across `components/ui/` and `components/micro/`.
- Keep site page and `components/app/` copy inside `messages/en/*.json`: read strings with `useTranslations` (or `getTranslations` inside server functions), and import `Link`, `usePathname`, `useRouter`, and `useSearchParams` from `@/lib/navigation`.
- Follow strict Biome a11y rules: avoid redundant ARIA roles on `div`/`span` and use semantic `<button>` / `<a href>` elements.
- Document every prop and every field of exported prop types with a single-line JSDoc comment (purpose, units, `Default: x`). `check:registry` fails on missing descriptions because they feed the API table, Markdown docs, registry JSON, and MCP `get_component_docs`.
- Keep usage snippets (`usageFile` or preview) free of `@/components/app/` and `@/components/previews/` imports; `check:registry` enforces this rule.
- Custom tokens beyond shadcn's defaults live in `lib/theme-css.ts` and ship automatically via the `theme` registry item (`lib/theme-registry.ts`) whenever `usesTheme` detects them.
- Keep `lib/agent-picker.ts` updated and run `bun run sync:skill` to regenerate the table in `skills/faderui/SKILL.md`. `check:registry` fails on drift or invalid slugs in `agent-picker.ts` or `skills/faderui/evals.json`.
- Every user-facing `feat:` or `fix:` gets one line in `lib/changelog/entries.ts` under the ship date (`YYYY-MM-DD`, newest first); skip internal chores.
- Update `updatedAt` in component dates whenever public behavior or docs change for an item.

## Building a component on UI SDK

Every interactive component in `components/ui/` sits on its `@ui-sdk/react` primitive (pinned at exact `0.1.0-beta.25`):

1. Read `node_modules/@ui-sdk/react/docs/llms.txt` and `node_modules/@ui-sdk/react/docs/components/<name>.md` first. Never import `@ui-sdk/core/web.css`; `src/styles/globals.css` imports `@ui-sdk/core/layer.css` first so the `ui-sdk` layer sits under Tailwind's.
2. For popups UI SDK mounts (`data-starting-style` / `data-ending-style`), use `PANEL_CLASS` and `usePanelMotion` from `lib/ui-sdk-popup.ts`:
   - Finish child animations inside the panel before close so UI SDK does not wait on staggered rows or highlights.
   - Use `--rows` / `--row` for staggered arrivals capped by `--stagger-max-ms`.
   - Keep rest values explicit (`translate: 0 0`, `scale: 1`, `filter: blur(0)`), exit `translate` at `0 0.01px`, and `data-reopen` + `holdForAFrame` for mid-exit reopens.
   - Mark keyboard opens/closes with `data-instant` (`source: "keyboard"`); pointer opens animate.
   - Under reduced motion, animate opacity only with `!` durations so `globals.css`'s reduced-motion rule does not zero them out.
3. Let UI SDK hold uncontrolled state unless the app passes `open` / `value` / `checked` — wrapping uncontrolled state manually breaks `agent.act()`.
4. Write both accessibility tests (`jest-axe` + keyboard navigation) and agent operability tests (`createAgent()` `snapshot()` / `act()`) in `tests/<slug>.a11y.test.tsx`. Run once with `globalThis.__UI_SDK_STRICT__ = true` under `bun test --conditions development --preload <file>` during development.
5. For popup components, mount a case under `data-harness="<slug>"` in `src/routes/-pages/dev-harness.tsx`, add the entry to `scripts/browser-check.cases.ts` targeting `/dev/harness`, and verify with `bun run check:browser -- --engine chromium --strict --only <slug>`.
6. `lib/ui-sdk-install.ts` pins `@ui-sdk/*` packages in registry output to `package.json` and emits the `@import "@ui-sdk/core/layer.css";` install note automatically when a component uses UI SDK.

## Building a custom primitive

When a micro-interaction in `components/micro/` has state with no matching `@ui-sdk/react` component, build a focused primitive with `definePrimitive` + `agent: { actions: [...] }` (read `node_modules/@ui-sdk/react/docs/core.md` and `node_modules/@ui-sdk/react/docs/agents.md`):

1. Rule out shipped `@ui-sdk/react` primitives first; decorative components with no state need no primitive.
2. Keep the primitive unexported above the component in the same file until a second component shares it.
3. Use `name` equal to the registry slug, put agent-visible keys in `controlled`, set `pending: true` during async work (and reject pending steps in `context.onDestroy`), keep `disabled` synced, throw clear sentences on invalid/refused states, and verify that every `agent.act()` call reflects actual DOM state.
4. For Motion-driven exits, leave `present` off the slot and animate inside `AnimatePresence` with `useReducedMotion()`.
5. Run `agent.act()` tests with `IS_REACT_ACT_ENVIRONMENT = false` when testing async `pending` state so React flushes updates immediately.

## Commits

Use Conventional Commits with lowercase types (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `build:`, `ci:`, `chore:`) and an imperative subject; explain the rationale in the body. Name branches `type/short-description`. Omit AI attribution and `Co-Authored-By` trailers. See the root `AGENTS.md` for what must never be committed.
