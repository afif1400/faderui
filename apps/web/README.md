# Fader UI web

The web component library (`components`, `micro-interactions`, `sounds`) and its docs site. Components are copied into an app as source through shadcn-compatible registry endpoints under `/r`.

```sh
bun install          # at the repository root
bun run dev          # http://localhost:3000
bun run check        # types, lint, registry and message validation
bun test             # accessibility and agent operability tests
bun run build        # prerender every page into dist/client
```

How the code is organised, and the rules for changing it, are in [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

Docs site shell and registry tooling started from [beUI](https://github.com/starc007/ui-components) (MIT). See [LICENSE](LICENSE).
