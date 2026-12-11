// Writes .build/pages.json: every page path, for the prerender step in
// vite.config.ts. Link crawling would miss pages nothing links to (guides are
// only in the sitemap).
import { mkdir, writeFile } from "node:fs/promises";
import { MCP_URL, SITE_URL } from "../lib/site";
import { sitemap } from "../lib/sitemap";
import { assertProductionOrigins, isStrictOriginMode } from "./origin-guard";

if (isStrictOriginMode()) {
  assertProductionOrigins({ siteUrl: SITE_URL, mcpUrl: MCP_URL });
}

// Pages the sitemap leaves out but that still need HTML. (/components is a
// redirect in _redirects, written by build-static.)
const EXTRA_PAGES = ["/playground", "/404"];

const paths = new Set<string>(EXTRA_PAGES);
for (const entry of sitemap()) {
  const path = entry.url.slice(SITE_URL.length) || "/";
  // Machine files (llms.txt) come from build-static, not the router.
  if (!/\.[a-z]+$/i.test(path)) paths.add(path);
}

await mkdir(".build", { recursive: true });
await writeFile(".build/pages.json", JSON.stringify([...paths].sort(), null, 2));
console.log(`Listed ${paths.size} pages for prerendering.`);
