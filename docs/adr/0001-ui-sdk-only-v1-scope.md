---
status: accepted
---

# UI SDK-only v1 scope and full visual rewrite

Fader UI v1 is a web-only library focused on three original sections: all 55 documented `@ui-sdk/react` components (54 visual controls plus the `@experimental` `preferences` helper, folding `cropImage` into `image-cropper`, each with one canonical install slug and extra styles as props/examples on the page), a curated set of ~12–16 high-utility micro-interactions, and a rewritten Web Audio sound engine with ~25–30 tactile sound presets. All inherited custom categories (Blocks, Agents, Casino, Charts, novelty motion pieces), the 21 `/compare/*` pages plus index, `/docs/openui`, legacy split-variant routes, and `apps/native` are removed from v1 (preserved behind a tagged pre-prune commit in `afif1400/faderui-archive`) so Fader UI launches as a cohesive product rather than a remix of upstream component ideas.

## Considered Options

- **Keep all 199 inherited web components and only swap behavior**: Leaves ~73% of component code and almost all component concepts identical to upstream.
- **Drop only non-UI-SDK components (keep 125)**: Still keeps upstream-specific sets like Casino, Charts, Agents, and Blocks.
- **UI SDK 55 + curated micro-interactions + rewritten sounds (chosen)**: Gives 100% `@ui-sdk/react` runtime agent-operability across the core component catalog while keeping the small, high-leverage tactile layer (micro-interactions and sounds) written fresh in Fader UI's own look and motion language.

## Consequences

- Every kept component is a new file written from `@ui-sdk/react` docs on Fader UI's site tokens (see `apps/web/src/styles/globals.css` and `apps/web/lib/theme-css.ts`, 11px control radius, 1px hairline seams, Anybody / Onest / Fragment Mono type, and the Speed fader) under `components/ui/`, `components/micro/`, and `lib/sounds/`.
- A Reference kit (`button`, `dialog`, `select`, `tabs`, `switch`, `toast`, `field`, `label`, `input`, `preferences`, plus 2 micro-interactions and 5 sounds) is built and approved before scaling out the remaining batches, and prefactors monolithic registry/about/SEO/preview files into per-component metadata files with explicit barrels (`merge=union` in `.gitattributes`).
- CI replaces `/compare/*` browser checks with a lightweight browser check targeting a single dev-only harness route (plus targeted checks for drag/layout controls where `happy-dom` cannot measure layout or run Web Animations).
- Active v1 pull requests land on private `afif1400/faderui-archive` (`master`); `afif1400/faderui` stays private until v1 is complete and rebuilt into a single clean commit.
