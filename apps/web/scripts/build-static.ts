// Runs after `vite build`. Writes everything the site serves that isn't a
// page into dist/client: registry JSON and Markdown, feeds, sitemap,
// robots.txt, social cards, `_redirects` and `_headers`. Cloudflare serves the
// folder as static assets; worker/index.ts serves the /r endpoints from
// dist/client/__worker/routes.json so their headers stay exact.
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { ReactElement } from "react";
import satori from "satori";
import { CHANGE_LABELS, CHANGELOG_PATH, changelogAnchor, changelogEntries, changelogItemLink } from "../lib/changelog";
import { buildComponentMarkdown } from "../lib/component-markdown";
import { categoryPath, componentPath } from "../lib/component-paths";
import {
  changelogMarkdown,
  playgroundMarkdown,
  seoIndexMarkdown,
  themesMarkdown,
} from "../lib/page-markdown";
import { buildGuideMarkdown, GUIDE_SLUGS } from "../lib/guide-markdown";
import { cardBackdrop, OG_ART_NAMES, OG_SIZE, type OgArt, type OgBackdrop } from "../lib/og";
import { loadCardFonts } from "../lib/og-fonts";
import { ogCardElement, ogCards } from "../lib/og-cards";
import { GITHUB_STARS_PATH, getGithubStarCount } from "../lib/github";
import { redirectsFile } from "../lib/redirects";
import { allComponents, registry } from "../lib/registry";
import {
  allRegistryTargets,
  allShadcnTargets,
  buildEntry,
  buildIndex,
  buildShadcnItem,
  buildShadcnRegistry,
} from "../lib/registry-server";
import { robotsTxt } from "../lib/robots";
import { SITE_TAGLINE } from "../lib/seo";
import { seoPagePath, seoPages } from "../lib/seo-pages";
import { seoPageMarkdown } from "../lib/seo-pages/markdown";
import { MCP_ENDPOINT, MCP_URL, SITE_URL } from "../lib/site";
import { escapeXml, sitemapXml } from "../lib/sitemap";
import { readSourceFile } from "../lib/source-files";
import { THEME_CSS } from "../lib/theme-css";
import { buildThemeItem, THEME_SLUG } from "../lib/theme-registry";
import {
  assertCleanDistOrigins,
  assertProductionOrigins,
  isStrictOriginMode,
} from "./origin-guard";

const OUT = "dist/client";
/** Bodies the Worker serves live here, out of the way of public URLs. */
const WORKER_DIR = "__worker";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
};
const CACHE = { "cache-control": "public, max-age=300, s-maxage=3600" };
const JSON_TYPE = { "content-type": "application/json" };

async function write(file: string, body: string | Uint8Array) {
  const target = path.join(OUT, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);
}

const json = (data: unknown) => JSON.stringify(data);

// Several outputs share these, and each one reads and bundles source files.
function once<T>(build: () => Promise<T>) {
  let result: Promise<T> | undefined;
  return () => {
    result ??= build();
    return result;
  };
}
const registryIndex = once(buildIndex);
const shadcnRegistry = once(buildShadcnRegistry);
const markdownCache = new Map<string, ReturnType<typeof buildComponentMarkdown>>();
function componentMarkdown(categorySlug: string, slug: string) {
  const key = `${categorySlug}/${slug}`;
  let markdown = markdownCache.get(key);
  if (!markdown) {
    markdown = buildComponentMarkdown(categorySlug, slug);
    markdownCache.set(key, markdown);
  }
  return markdown;
}

// ---------------------------------------------------------------------------
// /r: served by the Worker with the exact headers the old route handlers sent.

type WorkerRoute = { asset: string; headers: Record<string, string> };
const workerRoutes: Record<string, WorkerRoute> = {};

async function workerRoute(urlPath: string, body: string, headers: Record<string, string>) {
  const asset = `/${WORKER_DIR}${urlPath === "/" ? "/index" : urlPath}.body`;
  await write(asset, body);
  workerRoutes[urlPath] = { asset, headers };
}

async function buildRegistry() {
  await workerRoute("/r", json(await registryIndex()), {
    ...JSON_TYPE,
    ...CACHE,
    ...CORS,
    link: '</llms.txt>; rel="describedby"; type="text/plain"',
  });
  await workerRoute("/r/registry.json", json(await shadcnRegistry()), {
    ...JSON_TYPE,
    ...CACHE,
    ...CORS,
    link: '</r>; rel="alternate"; type="application/json", </llms.txt>; rel="describedby"; type="text/plain"',
  });

  for (const target of allRegistryTargets()) {
    const { slug, categorySlug, pageSlug } = target;
    const entry = await buildEntry(categorySlug, slug);
    const docsPath = componentPath(categorySlug, pageSlug);
    if (entry) {
      await workerRoute(`/r/${slug}`, json(entry), {
        ...JSON_TYPE,
        ...CACHE,
        ...CORS,
        link: `</r/${slug}/raw>; rel="alternate"; type="text/plain", <${docsPath}.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`,
      });
    }
    await workerRoute(`/r/${slug}/raw`, await readSourceFile(target.file), {
      "content-type": "text/plain; charset=utf-8",
      ...CACHE,
      ...CORS,
      "x-robots-tag": "noindex",
      link: `</r/${slug}>; rel="alternate"; type="application/json"`,
    });
    const markdown = await componentMarkdown(categorySlug, pageSlug);
    if (markdown) {
      await workerRoute(`/r/${slug}.md`, markdown, {
        "content-type": "text/markdown; charset=utf-8",
        ...CACHE,
        ...CORS,
        "x-robots-tag": "noindex",
        link: `<${docsPath}>; rel="canonical"; type="text/html"`,
      });
    }
  }

  // Fader UI's extra theme tokens, a registry dependency of components using them.
  const themeItem = json(buildThemeItem());
  await workerRoute(`/r/${THEME_SLUG}.json`, themeItem, {
    ...JSON_TYPE,
    ...CACHE,
    ...CORS,
    link: '</r/registry.json>; rel="collection"; type="application/json"',
  });
  await write(`/${THEME_SLUG}.json`, themeItem);

  for (const target of allShadcnTargets()) {
    const item = await buildShadcnItem(target.categorySlug, target.slug);
    if (!item) continue;
    await workerRoute(`/r/${target.slug}.json`, json(item), {
      ...JSON_TYPE,
      ...CACHE,
      ...CORS,
      link: '</r/registry.json>; rel="collection"; type="application/json"',
    });
    // shadcn directory items at /{slug}.json: same item without file contents.
    const directoryItem = await buildShadcnItem(target.categorySlug, target.slug, {
      includeContent: false,
    });
    if (directoryItem) await write(`/${target.slug}.json`, json(directoryItem));
  }

  await write(`/${WORKER_DIR}/routes.json`, json(workerRoutes));
}

// ---------------------------------------------------------------------------
// Plain static files.

async function buildMarkdownPages() {
  // Component Markdown at the page URL plus ".md".
  for (const component of allComponents()) {
    const markdown = await componentMarkdown(component.category.slug, component.slug);
    if (!markdown) continue;
    await write(`${componentPath(component.category.slug, component.slug)}.md`, markdown);
  }
  for (const slug of GUIDE_SLUGS) {
    const markdown = buildGuideMarkdown(slug);
    if (markdown) await write(`/docs/${slug}.md`, markdown);
  }
  for (const kind of ["guides"] as const) {
    for (const page of seoPages(kind)) {
      await write(`${seoPagePath(kind, page.slug)}.md`, seoPageMarkdown(kind, page));
    }
  }
  // List and site pages.
  await write("/guides.md", seoIndexMarkdown("guides"));
  await write(`${CHANGELOG_PATH}.md`, changelogMarkdown());
  await write("/themes.md", themesMarkdown());
  await write("/playground.md", playgroundMarkdown());
}

/** Docs guides and how-to guides, as Markdown sections. */
function guideSections() {
  const sections: string[] = [];
  for (const slug of GUIDE_SLUGS) {
    const markdown = buildGuideMarkdown(slug);
    if (markdown) sections.push(markdown.trim(), "", "---", "");
  }
  for (const kind of ["guides"] as const) {
    for (const page of seoPages(kind)) {
      sections.push(seoPageMarkdown(kind, page).trim(), "", "---", "");
    }
  }
  return sections;
}

/** One category's component docs, every page's Markdown in sidebar order. */
async function categorySections(categorySlug: string) {
  const sections: string[] = [];
  for (const component of allComponents()) {
    if (component.category.slug !== categorySlug) continue;
    const markdown = await componentMarkdown(component.category.slug, component.slug);
    if (markdown) sections.push(markdown.trim(), "", "---", "");
  }
  return sections;
}

/** The per-category doc files under /llms/, next to llms-full.txt. */
const LLMS_PARTS = [
  ...registry.map((category) => ({
    path: `/llms/${category.slug}.txt`,
    title: category.name,
    category: category.slug,
  })),
  { path: "/llms/guides.txt", title: "Guides", category: null },
];

/**
 * Every guide and component page's Markdown in one file, so an agent can load
 * the docs in one fetch, plus the same docs split by category under /llms/,
 * small enough for one context: an agent building chat UI loads
 * /llms/agents.txt rather than all of it.
 */
async function buildLlmsFullTxt() {
  const idx = await registryIndex();
  const header = (title: string) => [
    `# ${idx.name}${title ? `: ${title}` : ""}`,
    "",
    `> ${SITE_TAGLINE}.`,
    "",
    `Index: ${SITE_URL}/llms.txt`,
    "",
  ];
  const guides = guideSections();
  const byCategory = new Map<string, string[]>();
  for (const category of registry) byCategory.set(category.slug, await categorySections(category.slug));

  await write(
    "/llms-full.txt",
    [...header(""), ...guides, ...registry.flatMap((c) => byCategory.get(c.slug) ?? [])].join("\n"),
  );
  for (const part of LLMS_PARTS) {
    const body = part.category ? (byCategory.get(part.category) ?? []) : guides;
    await write(part.path, [...header(part.title), ...body].join("\n"));
  }
}

type RegistryIndex = Awaited<ReturnType<typeof buildIndex>>;

/** One category's pages as a Markdown list. */
function componentList(idx: RegistryIndex, categorySlug: string) {
  const installList = (slugs: string[]) => slugs.map((slug) => `\`${slug}\``).join(", ");
  return idx.components
    .filter((c) => c.category === categorySlug)
    .map((c) => `- [${c.name}](${c.markdown_url}): ${c.description} Install: ${installList(c.install_slugs)}`);
}

/** Each category page's Markdown twin: what the category holds and every page in it. */
async function buildCategoryMarkdown() {
  const idx = await registryIndex();
  for (const category of registry) {
    const list = componentList(idx, category.slug);
    await write(
      `${categoryPath(category.slug)}.md`,
      [
        `# ${category.name}`,
        "",
        `> ${category.description}`,
        "",
        `Install any page with \`npx shadcn@latest add @faderui/<install-slug>\`. Every page's full docs in one file: ${SITE_URL}/llms/${category.slug}.txt`,
        "",
        ...list,
        "",
      ].join("\n"),
    );
  }
}

/** llms.txt, which doubles as the home page's Markdown twin at /index.md. */
async function buildLlmsTxt() {
  const idx = await registryIndex();
  const lines = [
    `# ${idx.name}`,
    "",
    `> ${SITE_TAGLINE}.`,
    "",
    "Fader UI is copy-paste source, not a package: each component installs into the project with the shadcn CLI as `@faderui/<install-slug>`, with its npm dependencies and, when it uses them, Fader UI's extra theme tokens. Components are React with Tailwind CSS v4 and Framer Motion (`motion`), respect reduced motion, and take a `className` and `labels` for translation.",
    "",
    "## Start here",
    "",
    `1. Prepare the project once. With shadcn there is nothing to do beyond \`npx shadcn@latest init\` when components.json is missing. Without shadcn, paste ${idx.endpoints.theme_css} into globals.css.`,
    `2. Pick a component from the list further down, from ${idx.endpoints.index} (which gives each page's \`install_slugs\` and \`variants\`), or with \`search_components\` on the MCP server.`,
    `3. Load ${idx.endpoints.markdown_by_slug} before you write any code. It covers usage, each prop's type and default, the data types props expect, how the parts fit together, and accessibility.`,
    "4. Install: `npx shadcn@latest add @faderui/<install-slug>`. Every item installs through one canonical slug.",
    "5. Import the named exports from the files that were added. No `faderui` package exists to import from.",
    "",
    "## Endpoints",
    "",
    `- Every page with its install slugs and variants, as JSON: ${idx.endpoints.index}`,
    `- A component's docs in Markdown, by slug: ${idx.endpoints.markdown_by_slug}`,
    `- A component's files, dependencies, props and types, as JSON: ${idx.endpoints.detail}`,
    `- A component's source as plain text: ${idx.endpoints.raw}`,
    `- shadcn registry: ${idx.endpoints.shadcn_registry}`,
    `- A shadcn item that adds the theme tokens: ${idx.endpoints.theme_item}`,
    `- The theme tokens, as CSS: ${idx.endpoints.theme_css}`,
    `- The MCP server, over HTTP with no key: ${MCP_ENDPOINT}`,
    `- WebMCP: in browsers that have it, each page adds read-only tools to \`document.modelContext\` (\`search_components\`, \`get_component_docs\`, \`get_install_command\`, and \`read_page\`, which returns the open page as Markdown). Guide: ${SITE_URL}/docs/ai-agents#webmcp`,
    "- Agent skill: `npx skills add afif1400/faderui --skill faderui`",
    `- Skill: \`npx skills add afif1400/faderui --skill faderui\` or read ${SITE_URL}/skill.md`,
    `- Discovery: API catalog at ${SITE_URL}/.well-known/api-catalog, agent skill index at ${SITE_URL}/.well-known/agent-skills/index.json`,
    `- Docs for one category, one file each: ${LLMS_PARTS.map((part) => `${SITE_URL}${part.path}`).join(", ")}`,
    `- All the docs in a single large file: ${SITE_URL}/llms-full.txt`,
    "",
    "## Components",
    "",
    ...registry.flatMap((category) => {
      const list = componentList(idx, category.slug);
      if (!list.length) return [];
      return [
        `### ${category.name}`,
        "",
        `All ${category.name} docs in one file: ${SITE_URL}/llms/${category.slug}.txt`,
        "",
        ...list,
        "",
      ];
    }),
    "## Guides",
    "",
    `- [Getting started](${SITE_URL}/docs/getting-started.md): Prerequisites, the required UI SDK CSS layer, shadcn CLI installs, and optional Web Audio sounds.`,
    `- [Theme setup](${SITE_URL}/docs/theme.md): Where components get their colors, and how to add those tokens through shadcn or plain CSS.`,
    `- [Motion guide](${SITE_URL}/docs/motion-patterns.md): When to animate, which token to use, how long it should take, and what reduced motion keeps.`,
    `- [AI agents](${SITE_URL}/docs/ai-agents.md): How agents reach the components: the skill, the MCP server, WebMCP and the static endpoints.`,
    `- [Changelog](${SITE_URL}/changelog/rss.xml): An RSS feed of what was added, changed and fixed, newest first.`,
    "",
    ...(seoPages("guides").length
      ? [
          "## Walkthroughs",
          "",
          `- [All guides](${SITE_URL}/guides)`,
          ...seoPages("guides").map(
            (page) =>
              `- [${page.title}](${SITE_URL}${seoPagePath("guides", page.slug)}.md): ${page.description}`,
          ),
          "",
        ]
      : []),
    "## Installing without shadcn",
    "",
    "Read the component's detail JSON and write each entry of `files` at its `path`. That includes internal helpers such as `@/lib/utils`, which have type `util`. Then install the packages under `dependencies`, and add the theme tokens if the project does not have them yet.",
    "",
  ];
  await write("/llms.txt", lines.join("\n"));
  await write("/index.md", lines.join("\n"));
}

// ---------------------------------------------------------------------------
// /.well-known: where agents look for the site's APIs and skills.

/** RFC 9727 API catalog: the registry and the MCP server. */
function apiCatalog() {
  const docs = [
    { href: `${SITE_URL}/docs/ai-agents`, type: "text/html" },
    { href: `${SITE_URL}/llms.txt`, type: "text/plain" },
  ];
  return {
    linkset: [
      { anchor: `${SITE_URL}/r`, "service-doc": docs },
      { anchor: MCP_ENDPOINT, "service-doc": docs },
    ],
  };
}

/** The Fader UI agent skill, published at /skill.md and for Agent Skills discovery with its digest. */
async function buildAgentSkills() {
  const rawSkill = await readFile("skills/faderui/SKILL.md", "utf8");
  const skill = rawSkill
    .replaceAll("http://localhost:3000", SITE_URL)
    .replaceAll("http://localhost:8787", MCP_URL);
  const description = /^description:\s*(.+)$/m.exec(skill)?.[1]?.trim() ?? "";
  const url = "/.well-known/agent-skills/faderui/SKILL.md";
  await write(url, skill);
  await write("/skill.md", skill);
  await write(
    "/.well-known/agent-skills/index.json",
    JSON.stringify(
      {
        $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
        skills: [
          {
            name: "faderui",
            type: "skill-md",
            description,
            url,
            digest: `sha256:${createHash("sha256").update(skill).digest("hex")}`,
          },
        ],
      },
      null,
      2,
    ),
  );
}

/** RSS 2.0 feed of the changelog, one item per release. */
async function buildRss() {
  const items = changelogEntries
    .map((entry) => {
      const url = `${SITE_URL}${CHANGELOG_PATH}#${changelogAnchor(entry.date)}`;
      const list = entry.items
        .map((item) => {
          const link = changelogItemLink(item);
          const text = escapeXml(item.text);
          const body = link
            ? `${text} <a href="${SITE_URL}${link.href}">${escapeXml(link.label ?? "Learn more")}</a>`
            : text;
          return `<li><strong>${CHANGE_LABELS[item.type]}:</strong> ${body}</li>`;
        })
        .join("");
      const html = `${entry.summary ? `<p>${escapeXml(entry.summary)}</p>` : ""}<ul>${list}</ul>`;
      return [
        "<item>",
        `<title>${escapeXml(entry.title)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<pubDate>${new Date(`${entry.date}T00:00:00Z`).toUTCString()}</pubDate>`,
        `<description><![CDATA[${html}]]></description>`,
        "</item>",
      ].join("");
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Fader UI Changelog</title><link>${SITE_URL}${CHANGELOG_PATH}</link><description>New components, improvements and fixes in Fader UI.</description><language>en</language><atom:link href="${SITE_URL}${CHANGELOG_PATH}/rss.xml" rel="self" type="application/rss+xml"/>${items}</channel></rss>`;
  await write(`${CHANGELOG_PATH}/rss.xml`, xml);
}

// Rendering the system's fonts into each card costs time and changes no pixel.
const RESVG_OPTIONS = { font: { loadSystemFonts: false } } as const;

async function buildOgCards() {
  const fonts = await loadCardFonts();
  const render = async (element: ReactElement) =>
    new Resvg(await satori(element, { ...OG_SIZE, fonts }), RESVG_OPTIONS).render().asPng();
  const dataUri = (png: Buffer) => `data:image/png;base64,${png.toString("base64")}`;
  const art: OgArt = Object.fromEntries(
    await Promise.all(
      OG_ART_NAMES.map(async (name) => [name, dataUri(await readFile(path.join("public/og/art", `${name}.png`)))]),
    ),
  );
  const backdrop = async (name: OgBackdrop) => dataUri(await render(cardBackdrop(name, art)));
  const backdrops = { home: await backdrop("home"), item: await backdrop("item") };
  const cards = ogCards();
  // A few at a time: each render holds the 1200x630 bitmap in memory.
  for (let index = 0; index < cards.length; index += 8) {
    await Promise.all(
      cards.slice(index, index + 8).map(async (card) => {
        await write(card.path, await render(ogCardElement(card, backdrops)));
      }),
    );
  }
  return cards.length;
}

/** Response headers for the static files (Cloudflare `_headers`). */
const HEADERS = `/
  Link: </llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown", </.well-known/api-catalog>; rel="api-catalog", </.well-known/agent-skills/index.json>; rel="describedby"; type="application/json", </docs/ai-agents>; rel="service-doc"

/.well-known/api-catalog
  Content-Type: application/linkset+json
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, HEAD, OPTIONS
  Link: </.well-known/api-catalog>; rel="api-catalog"
  Cache-Control: public, max-age=300, s-maxage=3600

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/manifest.webmanifest
  Content-Type: application/manifest+json
  Cache-Control: public, max-age=3600

/og/cards/*
  Cache-Control: public, max-age=3600

/*.md
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  X-Robots-Tag: noindex
  Cache-Control: public, max-age=300, s-maxage=3600

/*.json
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  Cache-Control: public, max-age=300, s-maxage=3600

/llms.txt
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  Cache-Control: public, max-age=300, s-maxage=3600

/llms-full.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  Cache-Control: public, max-age=300, s-maxage=3600

/llms/*
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  Cache-Control: public, max-age=300, s-maxage=3600

/theme.css
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, OPTIONS
  Cache-Control: public, max-age=300, s-maxage=3600

/changelog/rss.xml
  Content-Type: application/rss+xml; charset=utf-8
  Cache-Control: public, max-age=300, s-maxage=3600

/__worker/*
  X-Robots-Tag: noindex
`;

const strictOrigin = isStrictOriginMode();
if (strictOrigin) {
  assertProductionOrigins({ siteUrl: SITE_URL, mcpUrl: MCP_URL });
}

const started = Date.now();
await rm(path.join(OUT, WORKER_DIR), { recursive: true, force: true });
await buildRegistry();
await buildMarkdownPages();
await Promise.all([
  buildLlmsTxt(),
  buildCategoryMarkdown(),
  buildAgentSkills(),
  write("/.well-known/api-catalog", JSON.stringify(apiCatalog(), null, 2)),
  buildLlmsFullTxt(),
  buildRss(),
  write("/registry.json", json(await shadcnRegistry())),
  write("/theme.css", THEME_CSS),
  write("/sitemap.xml", sitemapXml()),
  write("/robots.txt", robotsTxt()),
  write("/_redirects", redirectsFile()),
  write("/_headers", HEADERS),
  // Read by the site header. Fetched once per build, so page views never run
  // the Worker or spend GitHub's unauthenticated rate limit; null when GitHub
  // is unreachable, and the header then shows the link without a count.
  getGithubStarCount().then((count) => write(GITHUB_STARS_PATH, json({ count }))),
]);
const cardCount = await buildOgCards();
if (strictOrigin) {
  await assertCleanDistOrigins(OUT);
}
console.log(
  `Static build: ${Object.keys(workerRoutes).length} registry responses, ${cardCount} social cards, in ${((Date.now() - started) / 1000).toFixed(1)}s.`,
);
