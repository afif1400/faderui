// Markdown twins for the pages that have no component or guide behind them:
// list pages and site pages. Each one is written to `<page path>.md` by
// scripts/build-static.ts, and each page links it with
// rel="alternate" type="text/markdown". Build scripts only: it reads every
// message file.
import { messages } from "@/i18n/messages";
import { CHANGE_LABELS, CHANGELOG_FEED_PATH, CHANGELOG_PATH, changelogEntries, changelogItemLink } from "@/lib/changelog";
import { seoPagePath, seoPages } from "@/lib/seo-pages";
import type { SeoPageKind } from "@/lib/seo-pages/types";
import { SITE_URL } from "@/lib/site";

const url = (path: string) => `${SITE_URL}${path}`;
const quote = (value: string) => JSON.stringify(value);

/** Frontmatter, title and summary line, the same opening as the docs guides. */
function page(path: string, title: string, description: string, body: string[]) {
  return [
    "---",
    `title: ${quote(title)}`,
    `description: ${quote(description)}`,
    `documentation: ${quote(url(path))}`,
    `markdown: ${quote(url(`${path}.md`))}`,
    "---",
    "",
    `# ${title}`,
    "",
    `> ${description}`,
    "",
    ...body,
    "",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// List pages

/** /guides: every page of that kind. */
export function seoIndexMarkdown(kind: SeoPageKind) {
  const copy = messages.Docs.seoIndex[kind];
  const body = [
    copy.intro,
    "",
    ...seoPages(kind).map((entry) => `- [${entry.heading}](${url(`${seoPagePath(kind, entry.slug)}.md`)}): ${entry.description}`),
  ];
  return page(`/${kind}`, copy.title, copy.description, body);
}

/** /changelog: every release, newest first, with links to what changed. */
export function changelogMarkdown() {
  const copy = messages.Docs.changelog;
  const body = [`RSS: ${url(CHANGELOG_FEED_PATH)}`];
  for (const entry of changelogEntries) {
    body.push("", `## ${entry.title} (${entry.date})`, "");
    if (entry.summary) body.push(entry.summary, "");
    for (const item of entry.items) {
      const link = changelogItemLink(item);
      const target = link ? ` ${link.href.startsWith("http") ? link.href : url(link.href)}` : "";
      body.push(`- **${CHANGE_LABELS[item.type]}:** ${item.text}${target}`);
    }
  }
  return page(CHANGELOG_PATH, copy.title, copy.description, body);
}

// ---------------------------------------------------------------------------
// Site pages

/** /themes: what the theme picker does and where its CSS goes. */
export function themesMarkdown() {
  const copy = messages.Pages.themes;
  const body = [
    copy.intro,
    "",
    `- Colors: ${Object.values(copy.colors).join(", ")}`,
    `- Base grays: ${Object.values(copy.bases).join(", ")}`,
    `- Modes: ${Object.values(copy.modes).join(", ")}`,
    "",
    copy.cssHint,
    "",
    `The tokens every component uses, and how to install them: ${url("/docs/theme.md")}`,
    `Project setup and required UI SDK CSS layer: ${url("/docs/getting-started.md")}`,
  ];
  return page("/themes", copy.meta.title, copy.meta.description, body);
}

/** /playground: each motion type it teaches. */
export function playgroundMarkdown() {
  const copy = messages.Pages.playground;
  const types = ["spring", "tween", "stagger", "keyframes", "gestures", "layout", "scroll"] as const;
  const body = [
    copy.header.body,
    "",
    ...types.map((key) => `- **${copy[key].label}:** ${copy[key].blurb}`),
    "",
    `Motion tokens and recipes as text: ${url("/docs/motion-patterns.md")}`,
  ];
  return page("/playground", copy.meta.title, copy.meta.description, body);
}

/** /workbench: composite AI Agent Workbench showcase. */
export function workbenchMarkdown() {
  const copy = messages.Pages.workbench;
  const body = [
    copy.header.body,
    "",
    "- **Components combined:** `AiPromptInput`, `ReasoningTrace`, `ToolCallGroup` / `ToolCallCard`, `StreamingText`, `ArtifactSplitView`, `Switch`, `Slider`, `RollingCounter`, `StatusDot`, and `HoldToConfirm`.",
    "- **Runtime operability:** The run is scripted and calls no model. Its two `createAgent().act()` steps are real: they operate mounted `@ui-sdk/react` controls, and the strip below shows live `createAgent().snapshot()` state, with no CSS selectors.",
    "- **Synthesized sound:** Plays zero-asset Web Audio presets (`click`, `tick`, `toggle-on`, `detent`, `pop-in`, `success-chime`) on each milestone.",
    "",
    `Agent operability & MCP docs: ${url("/docs/ai-agents.md")}`,
  ];
  return page("/workbench", copy.meta.title, copy.meta.description, body);
}
