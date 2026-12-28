<div align="center">
  <img src="apps/web/public/mark.png" alt="Fader UI mark" width="48" height="48" />
  <h1>Fader UI</h1>
  <p><strong>React components AI can use. Changes you can undo.</strong></p>
  <p>
    157 spring-animated, agent-operable React &amp; Next.js components, micro-interactions, and zero-dependency Web Audio sounds built on <a href="https://ui-sdk.dev">Vercel Labs' UI SDK</a>, <a href="https://motion.dev">Motion</a>, and Tailwind CSS v4.
  </p>
  <p>
    <a href="https://faderui.pages.dev"><strong>Live Docs</strong></a> ·
    <a href="https://faderui.pages.dev/docs/getting-started">Getting Started</a> ·
    <a href="https://faderui.pages.dev/components">Components</a> ·
    <a href="https://faderui.pages.dev/micro-interactions">Micro-interactions</a> ·
    <a href="https://faderui.pages.dev/sounds">Sounds</a> ·
    <a href="https://faderui.pages.dev/docs/ai-agents">AI Agents &amp; MCP</a>
  </p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
    <a href="https://ui-sdk.dev"><img src="https://img.shields.io/badge/UI%20SDK-0.1.0--beta.25-black" alt="UI SDK 0.1.0-beta.25" /></a>
    <a href="https://faderui.pages.dev/components"><img src="https://img.shields.io/badge/catalog-157%20items-111111" alt="157 catalog items" /></a>
    <a href="https://faderui.pages.dev/skill.md"><img src="https://img.shields.io/badge/agent%20coverage-129%2F129%20verified-16a34a" alt="129/129 agent coverage verified" /></a>
  </p>

[![M8ven Verified](https://m8ven.ai/badge/mcp/afif1400-faderui-ghxmwn?variant=verified&v=f3d4e6b4c2ccdd8b6cbce8ad5acadd8f)](https://m8ven.ai/mcp/afif1400-faderui-ghxmwn?s=readme)

</div>

<br />

<a href="https://faderui.pages.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/preview-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/preview-light.png" />
    <img alt="The Fader UI home page: a desk full of components in the look an AI has just given them, with one button to undo it" src=".github/assets/preview-dark.png" width="100%" />
  </picture>
</a>

---

## Why Fader UI

- **Native agent operability, not DOM scraping.** Every interactive control is built on [`@ui-sdk/react`](https://ui-sdk.dev) and verified in CI against `createAgent().snapshot()` and `act()` — **129/129 interactive controls**, zero missing.
- **One coherent motion language.** Every spring, curve, stagger, and reduced-motion fade comes from shared tokens in `lib/ease.ts`. Pointer actions animate; keyboard actions (`Enter`, `Esc`) respond immediately; reduced motion preserves state without travel.
- **28 tactile UI sounds, zero audio files.** Synthesized directly in TypeScript via the Web Audio API. Opt-in per component (`sound`), lazy `AudioContext`, zero runtime sound dependencies.
- **Safe installs into existing shadcn/ui apps.** Uses Fader-scoped tokens (`fader-accent`, `ease-fader-*`) and never overwrites your app's shadcn `--accent`, Tailwind `ease-*` defaults, or `lib/utils.ts`.
- **Copy-paste ownership.** No runtime `faderui` package or lock-in — install source files directly into your repository via `shadcn@latest`, MCP, or plain Markdown.

## What's inside

| Section | Count | Highlights |
| --- | ---: | --- |
| [**Components**](https://faderui.pages.dev/components) | **108** | Full `@ui-sdk/react` primitive suite, AI chat and agent parts, studio controls — inputs, selection &amp; toggles, dialogs, drawers, popovers, menus, command palette, autocomplete, combobox, date/time/color pickers, image cropper, tree, timeline, waterfall, resizable, toast, and more |
| [**Micro-interactions**](https://faderui.pages.dev/micro-interactions) | **21** | Copy Button, Copy Badge, Like Button, Bookmark Button, Hold to Confirm, Expandable Search, Share Bar, Rolling Counter, Reaction Pill, Magnetic Button, Disclosure Chevron, Save Indicator, Status Dot, Spotlight Card, Scrub Number, Morph Button, Diff Slider, Shortcut Recorder, Audio Meter, Marquee Strip, Theme Toggle |
| [**Sounds**](https://faderui.pages.dev/sounds) | **28** | Pure Web Audio presets across clicks, ticks, detents, toggles, confirmations, alerts, transitions, and drag feedback |
| **Tooling &amp; Docs** | — | Live docs, Theme Studio, Playground, `/skill.md`, `/llms.txt`, WebMCP, and a free stateless Streamable HTTP MCP server |

---

## Quick start

**Prerequisites:** React 19, Tailwind CSS v4, and a project initialized with `npx shadcn@latest init` (Next.js, Vite, or TanStack Start).

### 1. Add the UI SDK CSS layer once

Put `@import "@ui-sdk/core/layer.css";` as the **first line** of your global stylesheet, above Tailwind:

```css
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
```

### 2. Install any component (zero config)

```bash
# npm
npx shadcn@latest add https://faderui.pages.dev/r/switch.json

# pnpm
pnpm dlx shadcn@latest add https://faderui.pages.dev/r/switch.json

# bun
bunx --bun shadcn@latest add https://faderui.pages.dev/r/switch.json
```

The command copies the component source, installs its dependencies, and adds Fader UI's extra CSS tokens automatically without touching your existing base palette or `lib/utils.ts`. See the full [Getting Started guide](https://faderui.pages.dev/docs/getting-started) for manual installs and sound setup.

---

## For AI agents

Fader UI is built for coding agents out of the box — pick whichever interface your agent speaks:

- **Agent Skill (`SKILL.md`):** Point your agent at [`https://faderui.pages.dev/skill.md`](https://faderui.pages.dev/skill.md) or install it directly:
  ```bash
  npx skills add afif1400/faderui --skill faderui
  ```
- **Remote MCP server (free, no API key):** `https://faderui.pages.dev/mcp`
  ```bash
  # Claude Code
  claude mcp add --transport http faderui https://faderui.pages.dev/mcp

  # Codex
  codex mcp add faderui --url https://faderui.pages.dev/mcp

  # Gemini CLI
  gemini mcp add --transport http faderui https://faderui.pages.dev/mcp
  ```
  Exposes 6 tools: `get_setup`, `list_components`, `search_components`, `get_component_docs`, `get_component`, and `get_install_command`.
- **Plain Markdown &amp; Discovery:** Every page has a `.md` sibling, plus [`/llms.txt`](https://faderui.pages.dev/llms.txt), `/.well-known/api-catalog`, `/.well-known/agent-skills/index.json`, and WebMCP (`document.modelContext`).

---

## Local development

Requires [Bun](https://bun.sh) 1.3.14.

```bash
bun install                      # once at the repository root

cd apps/web && bun run dev       # docs site at http://localhost:3000
cd mcp && bun run dev            # MCP worker at http://localhost:8787/mcp
```

Run verification from the root:

```bash
bun run check    # web + worker typecheck, Biome lint, 114-item registry check, i18n check, MCP typecheck, repo guards
bun run test     # 848 web accessibility (jest-axe) & createAgent() operability tests + MCP unit tests
bun run build    # static prerender, registry artifacts, social cards, and /skill.md
```

Browser popup-timing &amp; reduced-motion suite (Playwright Chromium):

```bash
bun run --cwd apps/web check:browser -- --engine chromium --strict
```

## Repository layout

| Path | Description |
| --- | --- |
| `apps/web` | Component library (`components`, `micro-interactions`, `sounds`), docs site (TanStack Start, React 19, Tailwind CSS 4, Motion, UI SDK), and static registry builder |
| `mcp` | Stateless Streamable HTTP MCP server (Cloudflare Worker) |
| `scripts/check-clean.sh` | Automated repository hygiene and attribution guards |
| `docs` | Architecture decision records (`docs/adr/`), research notes (`docs/research/`), and agent guides (`docs/agents/`) |
| `GLOSSARY.md` | Shared domain vocabulary |

---

## Built on &amp; credits

- **[UI SDK](https://ui-sdk.dev)** by Vercel Labs (`@ui-sdk/react`, `@ui-sdk/core`): accessible primitives and the `createAgent()` runtime bridge every Fader UI component builds on.
- **[Motion](https://motion.dev)** for spring and layout animations, and the browser **Web Audio API** for synthesized tactile sounds.
- **[beUI](https://github.com/starc007/ui-components)** (MIT, commit `8b9aa9b`): Fader UI started from beUI for its inherited docs site shell, Theme Studio, Playground, static registry tooling, and MCP server. All 108 components, 21 micro-interactions, and 28 sounds are written as new files per [ADR 0003](docs/adr/0003-origin-credit-and-pro-plumbing.md). Copyright notices live in [LICENSE](LICENSE) and [apps/web/LICENSE](apps/web/LICENSE).
- The repository keeps inactive Pro delivery scaffolding inherited from upstream, switched off unless `PRO_REGISTRY_URL`, `PRO_API_URL`, and `OAUTH_KV` are all set; everything shipped in Fader UI v1 is free and MIT licensed.

### Third-party assets

| Asset | Location | Licence |
| --- | --- | --- |
| Geist (social cards) | `apps/web/public/og/fonts/` (`@fontsource/geist` 5.3.1) | SIL OFL 1.1 (`Geist-OFL.txt`) |
| Geist &amp; Geist Mono (site typography) | `@fontsource-variable/geist`, `@fontsource-variable/geist-mono` | SIL OFL 1.1 |
| Lucide icons | `lucide-react` | ISC |
| Interface sounds | `apps/web/lib/sounds/` | Synthesized in TypeScript via Web Audio (no audio files) |

The logo mark (`apps/web/public/mark.png`) is original Fader UI artwork.

---

## Contributing &amp; security

- Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
- To report a security vulnerability privately, see [SECURITY.md](SECURITY.md).

## Licence

MIT — see [LICENSE](LICENSE).
