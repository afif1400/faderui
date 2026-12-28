import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { code, DocPage, DocRow, DocRows } from "@/components/app/docs/doc-page";
import { TEXT_LINK } from "@/components/app/docs/text-link";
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
      highlight(SKILL_SNIPPET, { lang: "bash" }),
      highlight(MCP_CLI_SNIPPET, { lang: "bash" }),
      highlight(MCP_MANUAL_SNIPPET, { lang: "json", filename: "mcp.json" }),
      highlight(WINDSURF_SNIPPET, { lang: "json", filename: "~/.codeium/windsurf/mcp_config.json" }),
      highlight(FETCH_SNIPPET, { lang: "ts", filename: "agent.ts" }),
      highlight(SHADCN_SNIPPET, { lang: "bash" }),
      highlight(ENTRY_SHAPE, { lang: "json", filename: "r/button" }),
    ]);
    return {
      metadata,
      messages: messages.Pages.aiAgents,
      code: { skill, mcpCli, mcpManual, mcpWindsurf, fetchFlow, shadcn, entryShape },
    };
  });

export type AIAgentsPageData = Awaited<ReturnType<typeof getAIAgentsPage>>;

/** Out of the site: a plain anchor in a new tab. */
const out = (href: string) => (chunks: ReactNode) => (
  <a href={href} target="_blank" rel="noreferrer noopener" className={TEXT_LINK}>
    {chunks}
  </a>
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
  const blocks = data.code;

  return (
    <DocPage
      title={t("header.title")}
      line={t("header.intro")}
      path={PAGE_PATH}
      parts={[
        {
          id: "agent-skill",
          title: t("agentSkill.title"),
          body: (
            <>
              <p>{t.rich("agentSkill.body", { code })}</p>
              <CodeBlock {...blocks.skill} />
            </>
          ),
        },
        {
          id: "mcp-server",
          title: t("mcpServer.title"),
          body: (
            <>
              <p>{t.rich("mcpServer.body", { code, url: MCP_ENDPOINT })}</p>
              <div className="flex flex-wrap gap-2">
                {/* Editor deep links: plain anchors, the editor takes it from there. */}
                {[
                  { href: CURSOR_INSTALL, label: t("mcpServer.addToCursor") },
                  { href: VSCODE_INSTALL, label: t("mcpServer.addToVsCode") },
                ].map(({ href, label }) => (
                  <a
                    key={href}
                    href={href}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-sm font-medium transition-colors hover:bg-surface-3 pointer-coarse:h-10"
                  >
                    {label}
                    <ArrowUpRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
                  </a>
                ))}
              </div>
              <CodeBlock {...blocks.mcpCli} />
              <p>{t("mcpServer.manual")}</p>
              <CodeBlock {...blocks.mcpManual} />
              <p>{t.rich("mcpServer.windsurf", { code })}</p>
              <CodeBlock {...blocks.mcpWindsurf} />
              <p>{t.rich("mcpServer.tools", { code })}</p>
            </>
          ),
        },
        {
          id: "webmcp",
          title: t("webmcp.title"),
          body: (
            <>
              <p>{t.rich("webmcp.body", { code, link: out(WEBMCP_SPEC_URL) })}</p>
              <p>{t.rich("webmcp.tools", { code })}</p>
              <p>{t.rich("webmcp.discovery", { code })}</p>
            </>
          ),
        },
        {
          id: "endpoints",
          title: t("endpoints.title"),
          body: (
            <DocRows>
              {ENDPOINTS.map(({ key, url }) => (
                <DocRow key={key} name={t(`endpoints.${key}.label`)}>
                  <code className="mb-1 block font-mono text-[14px] leading-6 text-foreground">
                    {/* A file, not a page of the site. One with a slug to fill in goes nowhere. */}
                    {url.includes("{") ? url : out(url)(url)}
                  </code>
                  {t(`endpoints.${key}.desc`)}
                </DocRow>
              ))}
            </DocRows>
          ),
        },
        {
          id: "agent-flow",
          title: t("agentFlow.title"),
          body: (
            <>
              <p>{t("agentFlow.body")}</p>
              <CodeBlock {...blocks.fetchFlow} />
            </>
          ),
        },
        {
          id: "shadcn-flow",
          title: t("shadcnFlow.title"),
          body: (
            <>
              <p>{t("shadcnFlow.body")}</p>
              <CodeBlock {...blocks.shadcn} />
            </>
          ),
        },
        {
          id: "entry-shape",
          title: t("entryShape.title"),
          body: (
            <>
              <p>{t.rich("entryShape.body", { code })}</p>
              <CodeBlock {...blocks.entryShape} />
            </>
          ),
        },
      ]}
    />
  );
}
