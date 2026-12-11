type Redirect = { source: string; destination: string };

/**
 * Cloudflare `_redirects` syntax: `*` is a splat (`:splat` in the target) and
 * `:name` matches one path segment. All are permanent (301).
 */
const REDIRECTS: Redirect[] = [
  { source: "/favicon.ico", destination: "/mark.png" },
];

/** Whether a `_redirects` source pattern matches `path`. */
export function redirectMatches(source: string, path: string) {
  const pattern = source
    .split("/")
    .map((segment) =>
      segment === "*"
        ? ".+"
        : segment.startsWith(":")
          ? "[^/]+"
          : segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .join("/");
  return new RegExp(`^${pattern}$`).test(path);
}

/** Every redirect source, for checks. */
export function redirectSources() {
  return REDIRECTS.map((redirect) => redirect.source);
}

/** The `_redirects` file, written by scripts/build-static.ts. */
export function redirectsFile() {
  // Cloudflare reads static rules before dynamic ones regardless of order,
  // but list them that way so the file reads the way it runs.
  const isDynamic = (redirect: Redirect) => /[*:]/.test(redirect.source);
  return [...REDIRECTS.filter((r) => !isDynamic(r)), ...REDIRECTS.filter(isDynamic)]
    .map((redirect) => `${redirect.source} ${redirect.destination} 301`)
    .join("\n")
    .concat("\n");
}
