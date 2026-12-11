# Contributing

Fader UI provides animated, agent-operable components, micro-interactions, and synthesized sounds built with React, TypeScript, `@ui-sdk/react`, Motion (`motion/react`), Web Audio, and Tailwind CSS.

## Before You Open a PR

Run the workspace checks before submitting:

```sh
bun install      # at the repository root
bun run check
bun test
```

The `bun run check` script verifies types, Biome lint rules, registry bundles, and message catalogs. `bun test` executes the accessibility and UI SDK agent operability test suite.

## Testing policy

Automated tests cover accessibility (`jest-axe`, keyboard focus, ARIA roles/states) and UI SDK agent operability (`createAgent()` `snapshot()` and `act()`), plus motion token parity (`tests/motion-tokens.test.ts`). Place new or updated checks in dedicated `tests/*.a11y.test.tsx` files wired through `tests/setup.ts`. Exercise real accessible states — including open overlays — without repeating existing assertions.

Do not add general unit, snapshot, style, or brittle animation-timing tests unless a maintainer specifically asks for them. Popup motion timing is verified through the dev-only browser harness (`bun run check:browser -- --engine chromium --strict` in CI).

Test altered interactions and visuals in a browser: verify keyboard focus and navigation, touch input where relevant, responsive sizing, reduced-motion behavior, and enter/exit transitions. Note what you verified — and anything you could not check — in the pull request description.

## Motion Conventions

All components share one motion language:

- Pull easing curves and spring configs from `lib/ease.ts` (`EASE_OUT`, `EASE_IN`, `EASE_IN_OUT`, `EASE_DRAWER`, `EASE_OUT_CSS`, and `SPRING_*`). Do not inline `cubic-bezier` strings or custom spring objects unless a component truly needs its own tuning; when it does, document the reason in a comment.
- Guard transform animations with `useReducedMotion()`. When reduced motion is active, keep opacity and color shifts so state changes stay clear, and remove spatial movement.
- Wrap decorative hover effects such as magnetic pull or tilt in `useHoverCapable()` so touch screens do not leave elements stuck in a hovered state.
- Restrict animations to `transform` and `opacity` rather than layout properties. Keep blur below 10px, and make exits quicker than entrances.

Importing shared modules internally is fine: the registry bundler traces `@/lib` and relative imports and packages those files alongside the component.

## Pull Requests

1. Start or join an issue before taking on substantial changes.
2. Work on a fork or a branch using the `type/short-description` format (for example `feat/date-picker` or `fix/accordion-close-bounce`). Format commit messages with [Conventional Commits](https://www.conventionalcommits.org) using the same types. No AI attribution or `Co-Authored-By` trailers.
3. Keep each PR scoped. Adding a component means shipping its source (written as a new file per `docs/adr/0003-origin-credit-and-pro-plumbing.md`), preview, registry metadata, accessibility + agent tests, and changelog entry in one change; `bun run check:registry` verifies the catalog.
4. Target `master` when opening the pull request.

Coding agents working here should follow [`skills/faderui/SKILL.md`](./skills/faderui/SKILL.md) and `AGENTS.md`.
