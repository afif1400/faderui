import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const LOOPBACK_PATTERN = /\b(?:localhost|127\.0\.0\.1)\b|\[::1\]/i;
const DIST_LOCALHOST_PATTERN = /\b(?:localhost|127\.0\.0\.1):(?:3000|8787)\b/gi;

const BINARY_EXTENSIONS = new Set([
  ".avif",
  ".br",
  ".eot",
  ".gif",
  ".gz",
  ".ico",
  ".jpeg",
  ".jpg",
  ".mp3",
  ".mp4",
  ".ogg",
  ".otf",
  ".pdf",
  ".png",
  ".ttf",
  ".wasm",
  ".wav",
  ".webm",
  ".webp",
  ".woff",
  ".woff2",
  ".zip",
]);

export type StrictOriginEnv = Record<string, string | undefined>;

/**
 * Opt-in strict production origin check:
 * - explicit `FADERUI_STRICT_ORIGIN=1` (or `true`),
 * - explicit `--strict-origin` CLI flag (used by `bun run build:prod`), or
 * - `CI=true` when `FADERUI_SITE_URL` is configured.
 *
 * Plain local builds and pre-domain CI builds (no `FADERUI_SITE_URL`) stay green.
 */
export function isStrictOriginMode(
  env: StrictOriginEnv = process.env,
  argv: string[] = process.argv.slice(2),
): boolean {
  const strictFlag = env.FADERUI_STRICT_ORIGIN?.trim().toLowerCase();
  if (strictFlag === "1" || strictFlag === "true") return true;
  if (argv.includes("--strict-origin")) return true;
  const isCi = env.CI === "true" || env.CI === "1";
  if (isCi && env.FADERUI_SITE_URL?.trim()) return true;
  return false;
}

function isLoopbackOrigin(value: string): boolean {
  if (LOOPBACK_PATTERN.test(value)) return true;
  try {
    const { hostname } = new URL(value);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]" ||
      hostname === "::1"
    );
  } catch {
    return true;
  }
}

/**
 * Fail fast if configured site or MCP origins still point at loopback hosts.
 */
export function assertProductionOrigins(origins: {
  siteUrl: string;
  mcpUrl: string;
}): void {
  const failures: string[] = [];
  if (isLoopbackOrigin(origins.siteUrl)) {
    failures.push(`SITE_URL="${origins.siteUrl}" (set FADERUI_SITE_URL)`);
  }
  if (isLoopbackOrigin(origins.mcpUrl)) {
    failures.push(`MCP_URL="${origins.mcpUrl}" (set FADERUI_MCP_URL)`);
  }
  if (failures.length > 0) {
    throw new Error(
      `Strict origin guard failed: production build cannot target localhost/127.0.0.1.\n  - ${failures.join("\n  - ")}`,
    );
  }
}

export type LocalhostViolation = {
  file: string;
  matches: string[];
};

async function walkFiles(root: string, current = root): Promise<string[]> {
  const entries = await readdir(current, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(current, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(root, fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

/**
 * Scan every generated text artifact under `distDir` (HTML, JSON, MD, llms.txt,
 * __worker/*, sitemap.xml, etc.) for leaked localhost:3000 / localhost:8787 URLs.
 */
export async function scanDistForLocalhost(
  distDir: string,
): Promise<LocalhostViolation[]> {
  const files = (await walkFiles(distDir)).sort();
  const violations: LocalhostViolation[] = [];

  for (const fullPath of files) {
    const ext = path.extname(fullPath).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) continue;

    const content = await readFile(fullPath, "utf8");
    const found = content.match(DIST_LOCALHOST_PATTERN);
    if (found && found.length > 0) {
      violations.push({
        file: path.relative(distDir, fullPath).split(path.sep).join("/"),
        matches: [...new Set(found)],
      });
    }
  }

  return violations;
}

export async function assertCleanDistOrigins(distDir: string): Promise<void> {
  const violations = await scanDistForLocalhost(distDir);
  if (violations.length === 0) return;

  const preview = violations
    .slice(0, 20)
    .map((v) => `  - ${v.file} (${v.matches.join(", ")})`)
    .join("\n");
  const remainder =
    violations.length > 20 ? `\n  ... and ${violations.length - 20} more file(s)` : "";

  throw new Error(
    `Strict origin guard failed: found dev localhost URLs in ${violations.length} generated file(s) under ${distDir}:\n${preview}${remainder}`,
  );
}
