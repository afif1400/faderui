import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { code, DocPage, DocRow, DocRows, strong } from "@/components/app/docs/doc-page";
import { TEXT_LINK } from "@/components/app/docs/text-link";
import { messages } from "@/i18n/messages";
import { getTranslations } from "@/i18n/server";
import { pageMetadata } from "@/lib/head";
import { highlight } from "@/lib/highlight";
import { Link } from "@/lib/navigation";
import { SITE_URL } from "@/lib/site";
import { UI_SDK_LAYER_IMPORT } from "@/lib/ui-sdk-install";
import { PageMessages } from "./page-messages";

const PAGE_PATH = "/docs/getting-started";

const PREREQ_SNIPPET = `# Next.js or Vite with React 19 and Tailwind CSS v4
npx shadcn@latest init`;

const CSS_LAYER_SNIPPET = `${UI_SDK_LAYER_IMPORT}
@import "tailwindcss";`;

const DIRECT_INSTALL_SNIPPET = `npx shadcn@latest add ${SITE_URL}/r/button.json`;

const NAMESPACE_CONFIG_SNIPPET = `{
  "registries": {
    "@faderui": "${SITE_URL}/r/{name}.json"
  }
}`;

const NAMESPACE_INSTALL_SNIPPET = `npx shadcn@latest add @faderui/button`;

const SOUND_INSTALL_SNIPPET = `npx shadcn@latest add ${SITE_URL}/r/click.json`;

const SOUND_USAGE_SNIPPET = `import { SoundProvider, useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";

function SaveButton() {
  const playClick = useSound(clickSound);
  return <button onClick={() => playClick()}>Save changes</button>;
}

export function App() {
  return (
    <SoundProvider enabled volume={0.8}>
      <SaveButton />
    </SoundProvider>
  );
}`;

const PREREQ_ITEMS = ["react", "tailwind", "shadcn"] as const;

const NEXT_LINKS = [
  { key: "aiAgents", href: "/docs/ai-agents" },
  { key: "theme", href: "/docs/theme" },
  { key: "motionPatterns", href: "/docs/motion-patterns" },
  { key: "components", href: "/components" },
] as const;

export const getGettingStartedPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    const t = getTranslations("Pages.gettingStarted.meta");
    const metadata = pageMetadata({
      path: PAGE_PATH,
      title: t("title"),
      description: t("description"),
      ogDescription: t("ogDescription"),
      type: "article",
      types: { "text/markdown": `${PAGE_PATH}.md` },
    });
    const [
      prereq,
      cssLayer,
      directInstall,
      namespaceConfig,
      namespaceInstall,
      soundInstall,
      soundUsage,
    ] = await Promise.all([
      highlight(PREREQ_SNIPPET, { lang: "bash" }),
      highlight(CSS_LAYER_SNIPPET, { lang: "css", filename: "globals.css" }),
      highlight(DIRECT_INSTALL_SNIPPET, { lang: "bash" }),
      highlight(NAMESPACE_CONFIG_SNIPPET, { lang: "json", filename: "components.json" }),
      highlight(NAMESPACE_INSTALL_SNIPPET, { lang: "bash" }),
      highlight(SOUND_INSTALL_SNIPPET, { lang: "bash" }),
      highlight(SOUND_USAGE_SNIPPET, { lang: "tsx", filename: "app.tsx" }),
    ]);
    return {
      metadata,
      messages: messages.Pages.gettingStarted,
      code: {
        prereq,
        cssLayer,
        directInstall,
        namespaceConfig,
        namespaceInstall,
        soundInstall,
        soundUsage,
      },
    };
  });

export type GettingStartedPageData = Awaited<ReturnType<typeof getGettingStartedPage>>;

export function GettingStartedPage({ data }: { data: GettingStartedPageData }) {
  return (
    <PageMessages page="gettingStarted" messages={data.messages}>
      <GettingStartedContent data={data} />
    </PageMessages>
  );
}

function GettingStartedContent({ data }: { data: GettingStartedPageData }) {
  const t = useTranslations("Pages.gettingStarted");
  const blocks = data.code;
  const link = (href: string) => (chunks: ReactNode) => (
    <Link href={href} className={TEXT_LINK}>
      {chunks}
    </Link>
  );

  return (
    <DocPage
      title={t("header.title")}
      line={t("header.intro")}
      path={PAGE_PATH}
      parts={[
        {
          id: "prerequisites",
          title: t("prerequisites.title"),
          body: (
            <>
              <p>{t("prerequisites.body")}</p>
              <DocRows>
                {PREREQ_ITEMS.map((item) => (
                  <DocRow key={item} name={t(`prerequisites.${item}.label`)}>
                    {t.rich(`prerequisites.${item}.detail`, { code })}
                  </DocRow>
                ))}
              </DocRows>
              <CodeBlock {...blocks.prereq} />
            </>
          ),
        },
        {
          id: "css-layer",
          title: t("cssLayer.title"),
          body: (
            <>
              <p>{t.rich("cssLayer.body", { code, strong })}</p>
              <CodeBlock {...blocks.cssLayer} />
              <p>{t.rich("cssLayer.why", { code, strong })}</p>
              <p>{t.rich("cssLayer.themeNote", { link: link("/docs/theme") })}</p>
            </>
          ),
        },
        {
          id: "install",
          title: t("install.title"),
          body: (
            <>
              <p>{t.rich("install.body", { code })}</p>
              <h3>{t("install.directTitle")}</h3>
              <p>{t.rich("install.directBody", { code })}</p>
              <CodeBlock {...blocks.directInstall} />
              <h3>{t("install.namespaceTitle")}</h3>
              <p>{t.rich("install.namespaceBody", { code })}</p>
              <CodeBlock {...blocks.namespaceConfig} />
              <p>{t("install.namespaceAfter")}</p>
              <CodeBlock {...blocks.namespaceInstall} />
            </>
          ),
        },
        {
          id: "sounds",
          title: t("sounds.title"),
          body: (
            <>
              <p>{t("sounds.body")}</p>
              <p>{t.rich("sounds.installBody", { code })}</p>
              <CodeBlock {...blocks.soundInstall} />
              <p>{t.rich("sounds.usageBody", { code })}</p>
              <CodeBlock {...blocks.soundUsage} />
              <p>{link("/sounds")(t("sounds.browseLink"))}</p>
            </>
          ),
        },
        {
          id: "next-steps",
          title: t("nextSteps.title"),
          body: (
            <>
              <p>{t("nextSteps.body")}</p>
              <DocRows>
                {NEXT_LINKS.map(({ key, href }) => (
                  <DocRow key={href} href={href} name={t(`nextSteps.${key}.title`)}>
                    {t(`nextSteps.${key}.description`)}
                  </DocRow>
                ))}
              </DocRows>
            </>
          ),
        },
      ]}
    />
  );
}
