# Contributing to Fader UI

Thanks for helping. This is a Bun workspace with two packages: `apps/web` (the component library and docs site) and `mcp` (the MCP server).

## Setup

You need [Bun](https://bun.sh) 1.3.14.

```sh
bun install                      # once, at the repository root
cd apps/web && bun run dev       # docs site, http://localhost:3000
cd mcp && bun run dev            # MCP server, http://localhost:8787/mcp
```

## Before you open a pull request

Run both from the repository root. Both must pass.

```sh
bun run check    # web typecheck, lint, registry and messages; MCP typecheck; repository guards
bun run test     # web accessibility and agent operability tests; MCP tests
```

Run `bun run build` too if you changed the registry, routes, or prerendering.

Working on components, micro-interactions, or sounds? Read [`apps/web/CONTRIBUTING.md`](apps/web/CONTRIBUTING.md) for the testing policy and motion conventions. Changes to the MCP server: see [`mcp/README.md`](mcp/README.md).

## Branches, commits, and pull requests

- **Branches:** `type/short-description`, for example `feat/date-picker` or `fix/accordion-close-bounce`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org), `type(scope): subject`. Types: `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci`, `chore`. Optional scopes: `web`, `mcp`, `guard`, `deps`. Write the subject in the imperative; use the body to say why. No AI attribution or `Co-Authored-By` trailers.
- **Pull requests** target `master`. Keep each one focused, and open an issue first for substantial changes.
- Describe what you verified in a browser (keyboard, touch, reduced motion) and anything you could not check.

## What not to commit

- Content whose licence is not confirmed, keys, account ids, or personal paths. `scripts/check-clean.sh` runs in `bun run check` and CI and will fail on these.
- `apps/web/LICENSE` stays byte for byte.

## Code of conduct

Be kind, assume good faith, and keep discussion about the work.

## Licence

By contributing, you agree that your contributions are licensed under the MIT licence in [LICENSE](LICENSE).
