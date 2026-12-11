---
status: accepted
---

# Upstream MIT credit and dormant Pro delivery plumbing

Even after rewriting all v1 components, micro-interactions, and sounds on `@ui-sdk/react`, the docs site shell, Theme Studio, Playground, static registry build scripts, and MCP server still derive from beUI (`starc007/ui-components`, MIT). Under MIT we keep `Copyright (c) 2026 Saurabh Chauhan` in `LICENSE` and `apps/web/LICENSE` and a clear README note distinguishing the inherited site/registry/MCP plumbing from Fader UI's v1 components and sounds. The `beUI Native` copyright line is removed from root `LICENSE` once `apps/native` is deleted, and the website footer omits upstream credit (owner decision, 2026-12-06).

In this repo, "original" for v1 components, micro-interactions, and sounds means a new file written from `@ui-sdk/react` docs and Fader UI's motion language, never an edited copy of an upstream file. Because every v1 registry item meets that bar, downloaded registry items stamp `"Fader UI"` in `apps/web/lib/credit.ts` once rewritten, while `LICENSE` and `README.md` carry the MIT attribution for the site, registry tooling, and MCP server.

Pro delivery plumbing (`mcp/src/pro-server.ts`, `mcp/src/pro-registry.ts`, `mcp/src/oauth.ts`, `apps/web/skills/faderui-pro`) stays in the repository switched off until `PRO_REGISTRY_URL`, `PRO_API_URL`, and `OAUTH_KV` are all configured (`apps/web/lib/pro-blocks.ts` may be retired during the blocks prune if unused); no paid content is ever committed (`pro/` is git-ignored) and site copy does not advertise a Pro tier.
