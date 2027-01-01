# Fader UI - agent guide

Animated, agent-operable components, micro-interactions, and synthesized sounds for React and Next.js, their docs site, and an MCP server. Docs site shell, registry tooling, and MCP server started from beUI (MIT); see `README.md` and `docs/adr/0003-origin-credit-and-pro-plumbing.md`.

## Layout

- `apps/web` - the web component library (`components`, `micro-interactions`, `sounds`) and docs site. Read `apps/web/AGENTS.md` before working there.
- `mcp` - MCP server for the web registry, a Cloudflare Worker. Read `mcp/README.md`.
- `scripts/check-clean.sh` - the guard described under "Rules".
- `GLOSSARY.md` and `docs/adr/` - domain vocabulary and architecture decisions. Specs and tickets live in Linear (team `PP`, project "Fader UI").
- `docs/research/` - primary-source research notes.

## Commands

One Bun workspace, Bun 1.3.14, one `bun.lock` at the root. Run `bun install` at the root.

```sh
bun run check    # web check, mcp typecheck, history & brand guards
bun run test     # web accessibility & agent operability tests, mcp test
bun run build    # static site prerender and registry build; run when asked or before a pull request
```

- Update dependencies with `bun update` inside one workspace. At the root it changes nothing.
- The MCP worker has no automated runtime test. After changing its dependencies or tools, run `bun run dev` in `mcp` and send `initialize` and `tools/list` requests to `http://localhost:8787/mcp`.

## Dependencies that are held on purpose

- `@ui-sdk/core` and `@ui-sdk/react` in `apps/web` are pinned to exact `0.1.0-beta.25`. Do not bump them mid-wave; beta APIs (including `@experimental` exports) can change between releases.
- `react` and `react-dom` in `apps/web` are pinned to `19.3.0` so only one copy of React resolves across the workspace and test runner.
- `@biomejs/biome` in `apps/web` is pinned to `2.5.14` to keep lint diagnostics stable across CI and local runs.
- `next-themes` in `apps/web` is pinned to `0.4.6`, because `patches/next-themes@0.4.6.patch` fits that version only. Without the patch, a visitor whose saved theme differs from the system's sees the demos vanish while a page loads. Before you change the version, check that the new one reads the system's theme on the first render.
- `ai` in `mcp` is `7.0.4`. With `7.1.1` the worker fails on `initialize` while typecheck still passes.
- `zod` for `@modelcontextprotocol/sdk` is the root copy, zod 3, the one `mcp` uses. The SDK also accepts zod 4. If an update adds a nested `@modelcontextprotocol/sdk/zod` entry to `bun.lock`, `bun run typecheck` in `mcp` runs out of memory; remove that entry and run `bun install`.
- `typescript` in the root `package.json` (`^5.9.3`) decides which version is hoisted for `apps/web` and `mcp`.

## Rules

- **History is public.** `afif1400/faderui` is the public repository (squashed cleanly from private `afif1400/faderui-archive`), and the guard applies to every commit. Never commit upstream's logo or brand files, blog, sponsors, analytics keys, account ids, Pro URLs, or an asset whose licence is not confirmed. Removing a file later does not remove it from history. `scripts/check-clean.sh history .` checks the current files and runs in `bun run check` and CI. `scripts/check-clean.sh commits master..HEAD` checks every commit on a branch; CI runs it on pull requests. Run it before a push.
- **Licence and credit.** `apps/web/LICENSE` stays byte for byte. The root `LICENSE` keeps the upstream web copyright line (`Copyright (c) 2026 Saurabh Chauhan`). The README credits beUI (MIT) for the inherited docs site, registry tooling, and MCP server; the site footer does not (owner decision, 2026-12-06). Do not describe the docs site, registry tooling, or MCP server as built from scratch; v1 components, micro-interactions, and sounds are written as new files per `docs/adr/0003-origin-credit-and-pro-plumbing.md`.
- **The old name** appears only in licence and credit lines. `scripts/check-clean.sh brand .` checks this.
- **Pro.** Paid content is never committed; `pro/` is git-ignored. The Pro delivery code (`mcp/src/pro-server.ts`, `mcp/src/pro-registry.ts`, `mcp/src/oauth.ts`, `apps/web/skills/faderui-pro`, `apps/web/lib/pro-blocks.ts`) is kept and switched off. It turns on only when `PRO_REGISTRY_URL`, `PRO_API_URL` and `OAUTH_KV` are all set. Site copy does not advertise a Pro tier.
- **Deployment & publishing.** No npm package is published. Do not publish to npm or register domains without explicit owner confirmation. Dev defaults in code stay `http://localhost:3000` and `http://localhost:8787`, overridden at build/deploy time via `FADERUI_SITE_URL` / `FADERUI_MCP_URL` (currently hosted at `https://faderui.pages.dev` and `https://faderui.pages.dev/mcp`).
- **Commits.** Small, each after `bun run check` and `bun run test` pass. [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`, with a lowercase type (`feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci`, `chore`), an optional scope (`web`, `mcp`, `guard`, `deps`) and an imperative subject; the body says why. No AI attribution and no `Co-Authored-By` lines, in commits or pull requests. Pull requests target `master`.
- **Branches.** `type/short-description` with the same types, lowercase words joined by hyphens: `feat/date-picker`, `fix/accordion-close-bounce`.

## Agent skills

### Issue tracker

Linear, the owner's personal workspace, team `PP`, project "Fader UI", reached through Composio. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, unchanged. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
