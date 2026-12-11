# Fader UI MCP server

Cloudflare Worker hosting a remote [MCP](https://modelcontextprotocol.io) server for Fader UI's web registry (`components`, `micro-interactions`, `sounds`). AI agents use it to browse, inspect, and install free components.

The free tools fetch directly from `localhost:3000/r/*` at request time (with edge caching), so newly added components show up without a worker redeploy. Every incoming request creates a stateless MCP server instance with no session persistence.

## Connect

Point your MCP client (such as Claude Desktop or Cursor) to:

```
http://localhost:8787/mcp
```

Connect over Streamable HTTP. The old `/sse` transport and its message endpoints have been retired and respond with `410`. Any client still pointing at SSE needs to move to Streamable HTTP on `/mcp`. Standalone `GET` stream requests to `/mcp` respond with `405`.

## Tools

| tool | input | returns |
|---|---|---|
| `get_setup` | none | initial project setup instructions and Fader UI theme tokens |
| `list_components` | `category?` | catalog entries across `components`, `micro-interactions`, and `sounds` with install slugs |
| `search_components` | `query` | ranked matches checking names and keywords before falling back to descriptions |
| `get_component_docs` | `slug` | full Markdown docs covering install, usage, props, types, composition, and accessibility |
| `get_component` | `slug` | metadata, npm dependencies, full source files, and install command |
| `get_install_command` | `slug`, `packageManager?` | verified shadcn CLI command formatted for the chosen package manager |

## Pro

The Pro endpoint (`/pro/mcp`, plus OAuth at `/authorize`) is disabled by default. It returns `404` unless `PRO_REGISTRY_URL`, `PRO_API_URL`, and an `OAUTH_KV` binding are all configured (`isProEnabled` in `src/pro-registry.ts`).

## Develop

```bash
bun install
bun run dev        # local worker at http://localhost:8787
bun run typecheck
```

## Deploy

```bash
bun run deploy
```

Set the `REGISTRY_URL` environment variable to target a different registry host (and optionally `MCP_URL` to override the advertised MCP origin on the landing response).

When deploying both `faderui-mcp` and `faderui-web` on the same Cloudflare zone, configure a Service Binding named `WEB_WORKER` targeting `faderui-web` in `wrangler.jsonc`:

```jsonc
"services": [
  { "binding": "WEB_WORKER", "service": "faderui-web" }
]
```

When `WEB_WORKER` is bound, registry fetches route directly worker-to-worker without hitting same-zone public fetch restrictions; when unbound (such as local dev), it falls back to `fetch(REGISTRY_URL)`.
