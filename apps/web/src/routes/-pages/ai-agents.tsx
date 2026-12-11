import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { CopyPage } from "@/components/app/docs/copy-page";
import { DocColumns, DocCrumbs, SECTION_HEADING } from "@/components/app/docs/doc-layout";
import { DocRail, type TocItem } from "@/components/app/docs/doc-rail";
import { GuideShell } from "@/components/app/docs/guide-shell";
import { AnchorHeading } from "@/components/app/docs/heading-anchor";
import { messages } from "@/i18n/messages";
import { getTranslations } from "@/i18n/server";
import { pageMetadata } from "@/lib/head";
import { highlight } from "@/lib/highlight";
import { MCP_ENDPOINT, SITE_URL } from "@/lib/site";
import { PageMessages } from "./page-messages";

const PAGE_PATH = "/docs/ai-agents";

const ENDPOINTS = [
  { key: "llmsTxt", url: "/llms.txt" },
  { key: "registryIndex", url: "/r" },
  { key: "componentDetail", url: "/r/{slug}" },
  { key: "shadcnCatalog", url: "/registry.json" },
  { key: "shadcnItem", url: "/r/{slug}.json" },
  { key: "rawSource", url: "/r/{slug}/raw" },
] as const;

const WEBMCP_SPEC_URL = "https://webmachinelearning.github.io/webmcp/";

// One-click installs. Cursor takes the mcp.json entry as base64 JSON; VS Code
// takes a named server as URL-encoded JSON.
const CURSOR_INSTALL = `cursor://anysphere.cursor-deeplink/mcp/install?name=faderui&config=${encodeURIComponent(
  btoa(JSON.stringify({ url: MCP_ENDPOINT })),
)}`;
const VSCODE_INSTALL = `vscode:mcp/install?${encodeURIComponent(
  JSON.stringify({ name: "faderui", type: "http", url: MCP_ENDPOINT }),
)}`;

// Windsurf reads `serverUrl`, not `url`, so it gets its own snippet.
const WINDSURF_SNIPPET = `{
  "mcpServers": {
    "faderui": {
      "serverUrl": "${MCP_ENDPOINT}"
    }
  }
}`;

const SKILL_SNIPPET = `npx skills add afif1400/faderui --skill faderui`;

const MCP_CLI_SNIPPET = `# Claude Code
claude mcp add --transport http faderui ${MCP_ENDPOINT}

# Codex
codex mcp add faderui --url ${MCP_ENDPOINT}

# Amp
amp mcp add faderui ${MCP_ENDPOINT}

# Gemini CLI
gemini mcp add --transport http faderui ${MCP_ENDPOINT}`;

const MCP_MANUAL_SNIPPET = `{
  "mcpServers": {
    "faderui": {
      "type": "http",
      "url": "${MCP_ENDPOINT}"
    }
  }
}`;

const FETCH_SNIPPET = `// 1. Discover what exists
const idx = await fetch('${SITE_URL}/r').then((r) => r.json());

// 2. Fetch a component
const entry = await fetch(\`${SITE_URL}/r/\${slug}\`).then((r) => r.json());

// 3. Write files into the user's project
for (const file of entry.files) {
  await writeFile(file.path, file.content);
}

// 4. Install external deps
await runShell(['bun', 'add', ...entry.dependencies]);`;

const SHADCN_SNIPPET = `# Registry namespace, once @faderui is in your components.json
npx shadcn@latest add @faderui/button

# Direct URL, no namespace needed
npx shadcn@latest add ${SITE_URL}/r/button.json`;

const ENTRY_SHAPE = `{
  "slug": "button",
  "name": "Button",
  "description": "Animated, agent-operable button built on UI SDK with spring press feedback and tactile focus states.",
  "category": "components",
  "page_url": "${SITE_URL}/components/button",
  "detail_url": "${SITE_URL}/r/button",
  "raw_url": "${SITE_URL}/r/button/raw",
  "dependencies": ["@ui-sdk/core", "@ui-sdk/react", "motion"],
  "internal": ["@/lib/utils", "@/lib/ease"],
  "files": [
    { "path": "components/ui/button.tsx", "type": "component", "content": "..." },
    { "path": "components/previews/components/button.preview.tsx", "type": "preview", "content": "..." },
    { "path": "lib/utils.ts", "type": "util", "content": "..." }
  ]
}`;

export const getAIAgentsPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    const t = getTranslations("Pages.aiAgents.meta");
    const metadata = pageMetadata({
      path: PAGE_PATH,
      title: t("title"),
      description: t("description"),
      type: "article",
      types: { "text/markdown": `${PAGE_PATH}.md` },
    });
    const [skill, mcpCli, mcpManual, mcpWindsurf, fetchFlow, shadcn, entryShape] = await Promise.all([
      highlight(SKILL_SNIPPET, { lang: "bash", filename: "terminal" }),
      highlight(MCP_CLI_SNIPPET, { lang: "bash", filename: "terminal" }),
      highlight(MCP_MANUAL_SNIPPET, { lang: "json", filename: "mcp.json" }),
      highlight(WINDSURF_SNIPPET, { lang: "json", filename: "~/.codeium/windsurf/mcp_config.json" }),
      highlight(FETCH_SNIPPET, { lang: "ts", filename: "agent.ts" }),
      highlight(SHADCN_SNIPPET, { lang: "bash", filename: "terminal" }),
      highlight(ENTRY_SHAPE, { lang: "json", filename: "r/button" }),
    ]);
    return {
      metadata,
      messages: messages.Pages.aiAgents,
      code: { skill, mcpCli, mcpManual, mcpWindsurf, fetchFlow, shadcn, entryShape },
    };
  });

export type AIAgentsPageData = Awaited<ReturnType<typeof getAIAgentsPage>>;

const code = (chunks: ReactNode) => (
  <code className="rounded bg-foreground/5 px-1.5 py-0.5 font-mono text-xs text-foreground">
    {chunks}
  </code>
);

export function AIAgentsPage({ data }: { data: AIAgentsPageData }) {
  return (
    <PageMessages page="aiAgents" messages={data.messages}>
      <AIAgentsContent data={data} />
    </PageMessages>
  );
}

function AIAgentsContent({ data }: { data: AIAgentsPageData }) {
  const t = useTranslations("Pages.aiAgents");
  const td = useTranslations("Docs");
  const blocks = data.code;

  const toc: TocItem[] = [
    { id: "agent-skill", label: t("agentSkill.title") },
    { id: "mcp-server", label: t("mcpServer.title") },
    { id: "webmcp", label: t("webmcp.title") },
    { id: "endpoints", label: t("endpoints.title") },
    { id: "agent-flow", label: t("agentFlow.title") },
    { id: "shadcn-flow", label: t("shadcnFlow.title") },
    { id: "entry-shape", label: t("entryShape.title") },
  ];

  return (
    <GuideShell>
      <DocCrumbs
        items={[
          { name: td("component.home"), href: "/" },
          { name: t("header.title") },
        ]}
      />
      <DocColumns railLabel={td("rail.label")} rail={<DocRail toc={toc} />}>
        <header id="overview" className="scroll-mt-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[0.94] font-extrabold tracking-[-0.03em] text-balance text-foreground [font-stretch:114%]">
              {t("header.title")}
            </h1>
            <CopyPage
              pageUrl={`${SITE_URL}${PAGE_PATH}`}
              markdownPath={`${PAGE_PATH}.md`}
            />
          </div>
          <p className="mt-4 max-w-[42em] text-pretty text-[16.5px] leading-[1.6] text-muted-foreground sm:text-lg">
            {t("header.intro")}
          </p>
        </header>

        <AnchorHeading
          id="agent-skill"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("agentSkill.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("agentSkill.body", { code })}
        </p>
        <div className="mt-4">
          <CodeBlock {...blocks.skill} />
        </div>

        <AnchorHeading
          id="mcp-server"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("mcpServer.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("mcpServer.body", { code, url: MCP_ENDPOINT })}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {/* Editor deep links: plain anchors, the editor takes it from there. */}
          {[
            { href: CURSOR_INSTALL, label: t("mcpServer.addToCursor") },
            { href: VSCODE_INSTALL, label: t("mcpServer.addToVsCode") },
          ].map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3.5 text-sm font-medium text-foreground outline-none transition-colors hover:border-(--color-border-strong) hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {label}
              <ArrowUpRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
            </a>
          ))}
        </div>
        <div className="mt-4">
          <CodeBlock {...blocks.mcpCli} />
        </div>
        <p className="mt-4 text-muted-foreground">{t("mcpServer.manual")}</p>
        <div className="mt-4">
          <CodeBlock {...blocks.mcpManual} />
        </div>
        <p className="mt-4 text-muted-foreground">{t.rich("mcpServer.windsurf", { code })}</p>
        <div className="mt-4">
          <CodeBlock {...blocks.mcpWindsurf} />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {t.rich("mcpServer.tools", { code })}
        </p>

        <AnchorHeading
          id="webmcp"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("webmcp.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("webmcp.body", {
            code,
            link: (chunks) => (
              <a
                href={WEBMCP_SPEC_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
        <p className="mt-4 max-w-[44em] text-muted-foreground">{t.rich("webmcp.tools", { code })}</p>
        <p className="mt-4 max-w-[44em] text-sm text-muted-foreground">{t.rich("webmcp.discovery", { code })}</p>

        <AnchorHeading
          id="endpoints"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("endpoints.title")}
        </AnchorHeading>
        <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
          {ENDPOINTS.map((e) => (
            <li
              key={e.url}
              className="flex items-start justify-between gap-4 p-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <code className="rounded-md bg-foreground/5 px-2 py-0.5 font-mono text-xs text-foreground">
                    {e.url}
                  </code>
                  <span className="text-sm font-medium text-foreground">
                    {t(`endpoints.${e.key}.label`)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t(`endpoints.${e.key}.desc`)}
                </p>
              </div>
              {!e.url.includes("{") ? (
                // Machine endpoints are not site routes, so a plain anchor.
                <a
                  href={e.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  {t("endpoints.open")}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ) : null}
            </li>
          ))}
        </ul>

        <AnchorHeading
          id="agent-flow"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("agentFlow.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">{t("agentFlow.body")}</p>
        <div className="mt-4">
          <CodeBlock {...blocks.fetchFlow} />
        </div>

        <AnchorHeading
          id="shadcn-flow"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("shadcnFlow.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">{t("shadcnFlow.body")}</p>
        <div className="mt-4">
          <CodeBlock {...blocks.shadcn} />
        </div>

        <AnchorHeading
          id="entry-shape"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("entryShape.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("entryShape.body", { code })}
        </p>
        <div className="mt-4">
          <CodeBlock {...blocks.entryShape} />
        </div>
      </DocColumns>
    </GuideShell>
  );
}
