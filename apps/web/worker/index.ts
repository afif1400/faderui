// The only code that runs per request. Everything else on the Fader UI site is a static
// asset (wrangler.jsonc `assets`), which Cloudflare serves without invoking
// this Worker. It runs first only for the paths in `run_worker_first`:
//   /r, /r/*   registry endpoints: extensionless JSON and text need their
//              content types and exact headers, which static assets can't set per file
//   /api/*     GitHub stars, old social card URLs
//   /mcp       optional reverse proxy to the MCP Worker when MCP_WORKER or MCP_ORIGIN is bound
import { getGithubStarCount } from "../lib/github";

type Env = {
  ASSETS: Fetcher;
  /** Optional Cloudflare Service Binding to `faderui-mcp`. */
  MCP_WORKER?: Fetcher;
  /** Optional upstream origin (e.g. `https://faderui-mcp.<subdomain>.workers.dev`) when proxying `/mcp`. */
  MCP_ORIGIN?: string;
};

type WorkerRoute = { asset: string; headers: Record<string, string> };

// Path → stored body and exact headers, written by scripts/build-static.ts.
// Read once per isolate; a failed read is dropped so the next request retries.
let registry: Promise<Record<string, WorkerRoute>> | undefined;
function loadRegistry(env: Env, url: URL) {
  if (!registry) {
    const loading = env.ASSETS.fetch(new URL("/__worker/routes.json", url)).then((response) => {
      if (!response.ok) throw new Error(`Registry routes missing: ${response.status}`);
      return response.json<Record<string, WorkerRoute>>();
    });
    loading.catch(() => {
      if (registry === loading) registry = undefined;
    });
    registry = loading;
  }
  return registry;
}

const RETRY_SECONDS = 30;

function registryUnavailable() {
  return Response.json(
    { error: "unavailable" },
    {
      status: 503,
      headers: { "Retry-After": String(RETRY_SECONDS), "Cache-Control": "no-store" },
    },
  );
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/$/, "") : url.pathname;

    if (pathname === "/api/github-stars") return githubStars(request, ctx);
    if (pathname === "/api/og") return legacyOgCard(url, env);
    if (pathname === "/mcp") return proxyMcp(request, url, env);

    const isRegistryPath = /^\/r(?:\/|$)/.test(pathname);
    if (isRegistryPath) {
      let routes: Record<string, WorkerRoute>;
      try {
        routes = await loadRegistry(env, url);
      } catch (error) {
        console.error("Registry routes unavailable", error);
        return registryUnavailable();
      }
      const route = routes[pathname];
      if (!route) return Response.json({ error: "not_found" }, { status: 404 });
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: route.headers });
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return Response.json(
          { error: "method_not_allowed" },
          { status: 405, headers: { Allow: "GET, HEAD, OPTIONS" } },
        );
      }
      const asset = await env.ASSETS.fetch(new URL(route.asset, url));
      // The route's headers describe its body; without one, say so plainly
      // rather than serve an error page under a JSON type and a long cache.
      if (!asset.ok) {
        await asset.body?.cancel();
        console.error(`Registry body missing for ${pathname}: ${asset.status}`);
        return registryUnavailable();
      }
      return new Response(request.method === "HEAD" ? null : asset.body, {
        status: asset.status,
        headers: route.headers,
      });
    }
    // Any other path that reached the Worker: hand it to the asset server
    // (static files, then the 404 page).
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

// ---------------------------------------------------------------------------

async function proxyMcp(request: Request, url: URL, env: Env) {
  if (env.MCP_WORKER) {
    return env.MCP_WORKER.fetch(request);
  }
  const origin = env.MCP_ORIGIN?.trim().replace(/\/+$/, "");
  if (!origin) {
    return Response.json({ error: "mcp_not_configured" }, { status: 404 });
  }
  const target = new URL(`/mcp${url.search}`, origin);
  const headers = new Headers(request.headers);
  headers.delete("host");
  return fetch(
    new Request(target.toString(), {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "manual",
    }),
  );
}

async function githubStars(request: Request, ctx: ExecutionContext) {
  // A fixed key prevents query strings from bypassing the shared edge cache.
  const key = new Request(new URL("/api/github-stars", request.url));
  const cache = caches.default;
  try {
    const cached = await cache.match(key);
    if (cached) return cached;
  } catch (error) {
    console.error("GitHub star cache read failed", error);
  }

  const count = await getGithubStarCount();
  // Cache unavailable results briefly as well: upstream failures must not cause
  // every visitor to retry GitHub. No polling or background revalidation.
  const ttl = count === null ? 300 : 3600;
  const response = Response.json(
    { count },
    {
      status: count === null ? 503 : 200,
      headers: {
        "Cache-Control": `public, max-age=${ttl}`,
        ...(count === null ? { "Retry-After": String(ttl) } : {}),
      },
    },
  );
  ctx.waitUntil(
    cache.put(key, response.clone()).catch((error) => console.error("GitHub star cache write failed", error)),
  );
  return response;
}

// Social sites keep the old /api/og?… image URLs. Point them at the static
// card, in order: component, category, page, guide, else the default card.
const OG_PARAMS = ["component", "category", "page", "guide"] as const;

async function legacyOgCard(url: URL, env: Env) {
  for (const kind of OG_PARAMS) {
    const slug = url.searchParams.get(kind);
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) continue;
    const path = `/og/cards/${kind}/${slug}.png`;
    const head = await env.ASSETS.fetch(new Request(new URL(path, url), { method: "HEAD" }));
    if (head.ok) return Response.redirect(new URL(path, url).toString(), 301);
  }
  return Response.redirect(new URL("/og/cards/default.png", url).toString(), 301);
}
