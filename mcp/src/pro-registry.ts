export type ProRegistryFile = {
  path: string;
  type: string;
  target: string;
  content?: string;
};

export type ProRegistryItem = {
  name: string;
  type: "registry:block";
  title: string;
  description: string;
  author: string;
  dependencies: string[];
  registryDependencies: string[];
  files: ProRegistryFile[];
};

/** An installable item as `/r/catalog.json` lists it: no file lists. */
export type ProCatalogItem = {
  name: string;
  title: string;
  description: string;
  platform: "web" | "mobile";
};

/** A React Native item in the Pro agent index (`/r`), for Mobile licenses. */
export type ProMobileComponent = {
  slug: string;
  name: string;
  description: string;
  platform: "mobile";
  kind: "block" | "screen" | "template";
  install_slug: string;
  item_url: string;
  page_url: string;
  expo_sdk: number;
};

export class ProRegistryError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ProRegistryError";
  }
}

/**
 * Pro is served only when its registry, its license API and the OAuth store
 * are all configured. None of them has a default, so a deploy without them
 * is a free-only server.
 */
export function isProEnabled(env: {
  PRO_REGISTRY_URL?: string;
  PRO_API_URL?: string;
  OAUTH_KV?: unknown;
}) {
  return Boolean(env.PRO_REGISTRY_URL && env.PRO_API_URL && env.OAUTH_KV);
}

function base(env: { PRO_REGISTRY_URL?: string }) {
  if (!env.PRO_REGISTRY_URL) throw new ProRegistryError("Pro is not configured.", 503);
  return env.PRO_REGISTRY_URL.replace(/\/$/, "");
}

async function fetchJson<T>(url: string, authorization: string): Promise<T> {
  // Private source must never enter caches.default or a shared Worker cache.
  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      authorization,
    },
    cf: { cacheTtl: 0 },
  });

  if (!response.ok) {
    const message =
      response.status === 401
        ? "The Pro registry rejected this Fader UI Pro token. It may have expired."
        : response.status === 404
          ? "No Fader UI Pro component has that slug."
          : `The Fader UI Pro registry responded with status ${response.status}.`;
    throw new ProRegistryError(message, response.status);
  }

  return (await response.json()) as T;
}

/** The license's installable items for listing and search: about 90 KB,
 * where registry.json, with every item's file list, is about 650 KB. */
export async function getProCatalog(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
) {
  const catalog = await fetchJson<{ items: ProCatalogItem[] }>(
    `${base(env)}/r/catalog.json`,
    authorization,
  );
  return catalog.items;
}

/** The license's React Native items; empty without mobile access. */
export async function getProMobileComponents(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
) {
  const index = await fetchJson<{ mobile_components?: ProMobileComponent[] }>(
    `${base(env)}/r`,
    authorization,
  );
  return index.mobile_components ?? [];
}

export function getProEntry(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
  slug: string,
) {
  return fetchJson<ProRegistryItem>(
    `${base(env)}/r/${encodeURIComponent(slug)}.json`,
    authorization,
  );
}

const PM_PREFIX = {
  bun: "bunx --bun",
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
} as const;

export type ProPackageManager = keyof typeof PM_PREFIX;
export const PRO_PACKAGE_MANAGERS = Object.keys(
  PM_PREFIX,
) as ProPackageManager[];

export function proInstallCommand(slug: string, pm: ProPackageManager) {
  return `${PM_PREFIX[pm]} shadcn@latest add @faderui-pro/${slug}`;
}

/** The `registries` block a project's components.json needs for Pro items. */
export function proRegistrySetup(env: { REGISTRY_URL?: string; PRO_REGISTRY_URL?: string }) {
  return {
    "@faderui": `${(env.REGISTRY_URL ?? "http://localhost:3000").replace(/\/$/, "")}/r/{name}.json`,
    "@faderui-pro": {
      url: `${base(env)}/r/{name}.json`,
      headers: {
        Authorization: "Bearer ${FADERUI_PRO_TOKEN}",
      },
    },
  };
}
