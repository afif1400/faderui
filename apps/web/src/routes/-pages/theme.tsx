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
import { Link } from "@/lib/navigation";
import { SITE_URL } from "@/lib/site";
import { THEME_CSS } from "@/lib/theme-css";
import { PageMessages } from "./page-messages";

const PAGE_PATH = "/docs/theme";

const SHADCN_INIT = `npx shadcn@latest add ${SITE_URL}/r/theme.json`;

const H2_CLASS = SECTION_HEADING;

export const getThemePage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    const t = getTranslations("Pages.theme.meta");
    const metadata = pageMetadata({
      path: PAGE_PATH,
      title: t("title"),
      description: t("description"),
      ogDescription: t("ogDescription"),
      type: "article",
      types: { "text/markdown": `${PAGE_PATH}.md` },
    });
    const [shadcnInit, themeCss] = await Promise.all([
      highlight(SHADCN_INIT, { lang: "bash", filename: "terminal" }),
      highlight(THEME_CSS, { lang: "css", filename: "globals.css" }),
    ]);
    return { metadata, messages: messages.Pages.theme, code: { shadcnInit, themeCss } };
  });

export type ThemePageData = Awaited<ReturnType<typeof getThemePage>>;

const code = (chunks: ReactNode) => (
  <code className="rounded bg-foreground/5 px-1.5 py-0.5 font-mono text-xs text-foreground">
    {chunks}
  </code>
);

export function ThemePage({ data }: { data: ThemePageData }) {
  return (
    <PageMessages page="theme" messages={data.messages}>
      <ThemeContent data={data} />
    </PageMessages>
  );
}

function ThemeContent({ data }: { data: ThemePageData }) {
  const t = useTranslations("Pages.theme");
  const td = useTranslations("Docs");

  const toc: TocItem[] = [
    { id: "shadcn-init", label: t("option1.title") },
    { id: "theme-css", label: t("option2.title") },
    { id: "customize", label: t("customize.title") },
  ];

  return (
    <GuideShell>
      <DocCrumbs
        items={[
          { name: td("component.home"), href: "/" },
          { name: t("title") },
        ]}
      />
      <DocColumns railLabel={td("rail.label")} rail={<DocRail toc={toc} />}>
        <header id="overview" className="scroll-mt-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[0.94] font-extrabold tracking-[-0.03em] text-balance text-foreground [font-stretch:114%]">
              {t("title")}
            </h1>
            <CopyPage pageUrl={`${SITE_URL}${PAGE_PATH}`} markdownPath={`${PAGE_PATH}.md`} />
          </div>
          <p className="mt-4 max-w-[42em] text-pretty text-[16.5px] leading-[1.6] text-muted-foreground sm:text-lg">
            {t.rich("intro", { code })}
          </p>
        </header>

        <AnchorHeading id="shadcn-init" className="mt-14" headingClassName={H2_CLASS}>
          {t("option1.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">{t("option1.body")}</p>
        <div className="mt-4">
          <CodeBlock {...data.code.shadcnInit} />
        </div>

        <AnchorHeading id="theme-css" className="mt-14" headingClassName={H2_CLASS}>
          {t("option2.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("option2.body", { code })}
        </p>
        <p className="mt-2.5 text-sm text-muted-foreground">
          {t.rich("option2.alsoAvailable", {
            // A static file, not a page, so a plain anchor.
            link: (chunks) => (
              <a
                href="/theme.css"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-foreground underline underline-offset-4"
              >
                {chunks}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            ),
          })}
        </p>
        <div className="mt-4">
          <CodeBlock {...data.code.themeCss} />
        </div>

        <AnchorHeading id="customize" className="mt-14" headingClassName={H2_CLASS}>
          {t("customize.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("customize.body", {
            link: (chunks) => (
              <Link href="/themes" className="text-foreground underline underline-offset-4">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </DocColumns>
    </GuideShell>
  );
}
