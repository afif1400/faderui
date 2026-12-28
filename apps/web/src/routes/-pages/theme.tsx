import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { code, DocPage } from "@/components/app/docs/doc-page";
import { TEXT_LINK } from "@/components/app/docs/text-link";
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
      highlight(SHADCN_INIT, { lang: "bash" }),
      highlight(THEME_CSS, { lang: "css", filename: "globals.css" }),
    ]);
    return { metadata, messages: messages.Pages.theme, code: { shadcnInit, themeCss } };
  });

export type ThemePageData = Awaited<ReturnType<typeof getThemePage>>;

export function ThemePage({ data }: { data: ThemePageData }) {
  return (
    <PageMessages page="theme" messages={data.messages}>
      <ThemeContent data={data} />
    </PageMessages>
  );
}

function ThemeContent({ data }: { data: ThemePageData }) {
  const t = useTranslations("Pages.theme");

  return (
    <DocPage
      title={t("title")}
      line={t.rich("intro", { code })}
      path={PAGE_PATH}
      parts={[
        {
          id: "shadcn-init",
          title: t("option1.title"),
          body: (
            <>
              <p>{t("option1.body")}</p>
              <CodeBlock {...data.code.shadcnInit} />
            </>
          ),
        },
        {
          id: "theme-css",
          title: t("option2.title"),
          body: (
            <>
              <p>{t.rich("option2.body", { code })}</p>
              <CodeBlock {...data.code.themeCss} />
              <p>
                {t.rich("option2.alsoAvailable", {
                  // A static file, not a page, so a plain anchor.
                  link: (chunks) => (
                    <a href="/theme.css" target="_blank" rel="noreferrer noopener" className={TEXT_LINK}>
                      {chunks}
                    </a>
                  ),
                })}
              </p>
            </>
          ),
        },
        {
          id: "customize",
          title: t("customize.title"),
          body: (
            <p>
              {t.rich("customize.body", {
                link: (chunks) => (
                  <Link href="/themes" className={TEXT_LINK}>
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          ),
        },
      ]}
    />
  );
}
