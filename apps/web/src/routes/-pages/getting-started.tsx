import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { ArrowRight, Check } from "lucide-react";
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
      highlight(PREREQ_SNIPPET, { lang: "bash", filename: "terminal" }),
      highlight(CSS_LAYER_SNIPPET, { lang: "css", filename: "globals.css" }),
      highlight(DIRECT_INSTALL_SNIPPET, { lang: "bash", filename: "terminal" }),
      highlight(NAMESPACE_CONFIG_SNIPPET, { lang: "json", filename: "components.json" }),
      highlight(NAMESPACE_INSTALL_SNIPPET, { lang: "bash", filename: "terminal" }),
      highlight(SOUND_INSTALL_SNIPPET, { lang: "bash", filename: "terminal" }),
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

const code = (chunks: ReactNode) => (
  <code className="rounded bg-foreground/5 px-1.5 py-0.5 font-mono text-xs text-foreground">
    {chunks}
  </code>
);

const strong = (chunks: ReactNode) => (
  <strong className="font-semibold text-foreground">{chunks}</strong>
);

export function GettingStartedPage({ data }: { data: GettingStartedPageData }) {
  return (
    <PageMessages page="gettingStarted" messages={data.messages}>
      <GettingStartedContent data={data} />
    </PageMessages>
  );
}

function GettingStartedContent({ data }: { data: GettingStartedPageData }) {
  const t = useTranslations("Pages.gettingStarted");
  const td = useTranslations("Docs");
  const blocks = data.code;

  const toc: TocItem[] = [
    { id: "prerequisites", label: t("prerequisites.title") },
    { id: "css-layer", label: t("cssLayer.title") },
    { id: "install", label: t("install.title") },
    { id: "sounds", label: t("sounds.title") },
    { id: "next-steps", label: t("nextSteps.title") },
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
          id="prerequisites"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("prerequisites.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t("prerequisites.body")}
        </p>
        <ul className="mt-5 grid gap-2.5">
          {PREREQ_ITEMS.map((item) => (
            <li
              key={item}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-3 rounded-[14px] border border-border bg-card px-4 py-3.5"
            >
              <span className="mt-0.5 grid size-6 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--success)_16%,transparent)] text-success">
                <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {t(`prerequisites.${item}.label`)}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {t.rich(`prerequisites.${item}.detail`, { code })}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <CodeBlock {...blocks.prereq} />
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-3">
          <AnchorHeading id="css-layer" headingClassName={SECTION_HEADING}>
            {t("cssLayer.title")}
          </AnchorHeading>
          <span className="inline-flex h-6 items-center rounded-full border border-border-strong bg-surface-2 px-2.5 text-xs font-semibold text-foreground">
            {t("cssLayer.badge")}
          </span>
        </div>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("cssLayer.body", { code, strong })}
        </p>
        <div className="mt-4">
          <CodeBlock {...blocks.cssLayer} />
        </div>
        <div className="mt-4 rounded-2xl border border-border-strong bg-card p-5">
          <p className="text-sm font-semibold text-foreground">{t("cssLayer.whyTitle")}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {t.rich("cssLayer.whyBody", { code })}
          </p>
        </div>
        <p className="mt-4 max-w-[44em] text-sm text-muted-foreground">
          {t.rich("cssLayer.themeNote", {
            link: (chunks) => (
              <Link
                href="/docs/theme"
                className="text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>

        <AnchorHeading
          id="install"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("install.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t.rich("install.body", { code })}
        </p>

        <h3 className="mt-7 font-sans text-base font-semibold text-foreground">
          {t("install.directTitle")}
        </h3>
        <p className="mt-1.5 max-w-[44em] text-sm text-muted-foreground">
          {t.rich("install.directBody", { code })}
        </p>
        <div className="mt-3">
          <CodeBlock {...blocks.directInstall} />
        </div>

        <h3 className="mt-8 font-sans text-base font-semibold text-foreground">
          {t("install.namespaceTitle")}
        </h3>
        <p className="mt-1.5 max-w-[44em] text-sm text-muted-foreground">
          {t.rich("install.namespaceBody", { code })}
        </p>
        <div className="mt-3">
          <CodeBlock {...blocks.namespaceConfig} />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {t("install.namespaceAfter")}
        </p>
        <div className="mt-3">
          <CodeBlock {...blocks.namespaceInstall} />
        </div>

        <AnchorHeading
          id="sounds"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("sounds.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t("sounds.body")}
        </p>
        <p className="mt-4 max-w-[44em] text-sm text-muted-foreground">
          {t.rich("sounds.installBody", { code })}
        </p>
        <div className="mt-3">
          <CodeBlock {...blocks.soundInstall} />
        </div>
        <p className="mt-5 max-w-[44em] text-sm text-muted-foreground">
          {t.rich("sounds.usageBody", { code })}
        </p>
        <div className="mt-3">
          <CodeBlock {...blocks.soundUsage} />
        </div>
        <p className="mt-4 text-sm">
          <Link
            href="/sounds"
            className="inline-flex items-center gap-1.5 font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground"
          >
            {t("sounds.browseLink")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </p>

        <AnchorHeading
          id="next-steps"
          className="mt-14"
          headingClassName={SECTION_HEADING}
        >
          {t("nextSteps.title")}
        </AnchorHeading>
        <p className="mt-3 max-w-[44em] text-muted-foreground">
          {t("nextSteps.body")}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {NEXT_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 transition-[border-color,background-color] duration-150 hover:border-border-strong hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div>
                <p className="flex items-center justify-between gap-2 text-[15px] font-semibold text-foreground">
                  <span>{t(`nextSteps.${item.key}.title`)}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                  />
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {t(`nextSteps.${item.key}.description`)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </DocColumns>
    </GuideShell>
  );
}
