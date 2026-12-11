// Thin typed client over the live Fader UI registry endpoints. The MCP server owns
// no data: it reads localhost:3000/r/* at runtime so new components appear without a
// worker redeploy. Responses are cached at the edge for a short TTL.

export type IndexVariant = { slug: string; name: string; install_slug: string };

export type IndexComponent = {
  slug: string;
  name: string;
  description: string;
  category: string;
  /** Search aliases. Older index builds may omit it. */
  keywords?: string[];
  /** What `shadcn add @faderui/<slug>` accepts for this page. */
  install_slugs?: string[];
  /** Installable variants of a page that splits into them. */
  variants?: IndexVariant[];
  detail_url: string;
  raw_url: string;
  page_url: string;
  markdown_url?: string;
};

export type RegistryIndex = {
  name: string;
  description: string;
  site: string;
  setup?: string;
  endpoints?: Record<string, string>;
  categories: { slug: string; name: string; description: string }[];
  components: IndexComponent[];
};

/** Every install slug, mapped to its page, from the index. */
export function installSlugs(index: RegistryIndex) {
  const slugs = new Map<string, IndexComponent>();
  for (const component of index.components) {
    for (const slug of component.install_slugs ?? [component.slug]) slugs.set(slug, component);
  }
  return slugs;
}

export type RegistryFile = {
  path: string;
  type: "component" | "preview" | "util";
  content: string;
};

export type RegistryEntry = {
  slug: string;
  name: string;
  description: string;
  category: string;
  detail_url: string;
  raw_url: string;
  page_url: string;
  dependencies: string[];
  internal: string[];
  files: RegistryFile[];
};

export const DEFAULT_REGISTRY_URL = "http://localhost:3000";

export type RegistryEnv = {
  REGISTRY_URL?: string;
  /** Optional Cloudflare Service Binding to `faderui-web` for same-zone fetches. */
  WEB_WORKER?: Pick<Fetcher, "fetch">;
};

const TTL_SECONDS = 300;

export function resolveRegistryUrl(env: { REGISTRY_URL?: string }): string {
  return (env.REGISTRY_URL ?? DEFAULT_REGISTRY_URL).replace(/\/+$/, "");
}

function edgeCache(): Cache | undefined {
  return typeof caches !== "undefined" ? caches.default : undefined;
}

function fetchRegistry(env: RegistryEnv, request: Request): Promise<Response> {
  if (env.WEB_WORKER) {
    return env.WEB_WORKER.fetch(request);
  }
  return fetch(request);
}

async function fetchJson<T>(env: RegistryEnv, url: string): Promise<T> {
  const cache = edgeCache();
  const cacheKey = new Request(url, { headers: { accept: "application/json" } });

  const cached = await cache?.match(cacheKey);
  if (cached) return (await cached.json()) as T;

  const res = await fetchRegistry(env, cacheKey.clone());
  if (!res.ok) {
    throw new Error(`Registry responded ${res.status} for ${url}`);
  }

  // Re-wrap so we control the cache header, then store a clone.
  const body = await res.text();
  if (cache) {
    const cacheable = new Response(body, {
      headers: {
        "content-type": "application/json",
        "cache-control": `public, max-age=${TTL_SECONDS}`,
      },
    });
    await cache.put(cacheKey, cacheable.clone());
  }

  return JSON.parse(body) as T;
}

export function getIndex(env: RegistryEnv) {
  return fetchJson<RegistryIndex>(env, `${resolveRegistryUrl(env)}/r`);
}

export function getEntry(env: RegistryEnv, slug: string) {
  return fetchJson<RegistryEntry>(env, `${resolveRegistryUrl(env)}/r/${encodeURIComponent(slug)}`);
}

/** A component's Markdown docs (install, usage, props, types, guidance). */
export async function getMarkdown(env: RegistryEnv, slug: string) {
  const url = `${resolveRegistryUrl(env)}/r/${encodeURIComponent(slug)}.md`;
  const cache = edgeCache();
  const cacheKey = new Request(url, { headers: { accept: "text/markdown" } });
  const cached = await cache?.match(cacheKey);
  if (cached) return cached.text();
  const res = await fetchRegistry(env, cacheKey.clone());
  if (!res.ok) throw new Error(`Registry responded ${res.status} for ${url}`);
  const body = await res.text();
  if (cache) {
    await cache.put(
      cacheKey,
      new Response(body, {
        headers: {
          "content-type": "text/markdown; charset=utf-8",
          "cache-control": `public, max-age=${TTL_SECONDS}`,
        },
      }),
    );
  }
  return body;
}

const PM_PREFIX = {
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
} as const;

export type PackageManager = keyof typeof PM_PREFIX;
export const PACKAGE_MANAGERS = Object.keys(PM_PREFIX) as PackageManager[];

/** The shadcn install command for a component, using the zero-config registry item URL. */
export function installCommand(slug: string, pm: PackageManager, registryUrl = DEFAULT_REGISTRY_URL) {
  const base = registryUrl.replace(/\/+$/, "");
  return `${PM_PREFIX[pm]} shadcn@latest add ${base}/r/${slug}.json`;
}
