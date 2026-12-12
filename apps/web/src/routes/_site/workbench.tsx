import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { SiteFooter } from "@/components/app/chrome/site-footer";
import { AiAgentWorkbench } from "@/components/app/workbench/ai-agent-workbench";
import { messages } from "@/i18n/messages";
import { getTranslations } from "@/i18n/server";
import { loaderHead, pageMetadata } from "@/lib/head";
import { Link } from "@/lib/navigation";
import { PageMessages } from "../-pages/page-messages";

const getWorkbenchPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    const t = getTranslations("Pages.workbench.meta");
    const metadata = pageMetadata({
      path: "/workbench",
      title: t("title"),
      description: t("description"),
      types: { "text/markdown": "/workbench.md" },
    });
    return { metadata, messages: messages.Pages.workbench };
  });

function WorkbenchView() {
  const t = useTranslations("Pages.workbench.header");
  return (
    <div className="site-wrap pt-7 pb-6 sm:pt-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {t("body")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/docs/ai-agents"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("agentGuide")}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
          <Link
            href="/components"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("browseComponents")}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </header>

      <AiAgentWorkbench />
    </div>
  );
}

export const Route = createFileRoute("/_site/workbench")({
  loader: () => getWorkbenchPage(),
  head: loaderHead,
  component: function WorkbenchPage() {
    const data = Route.useLoaderData();
    return (
      <PageMessages page="workbench" messages={data.messages}>
        <WorkbenchView />
        <SiteFooter />
      </PageMessages>
    );
  },
});
