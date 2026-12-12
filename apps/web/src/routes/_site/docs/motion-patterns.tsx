import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useTranslations } from "use-intl";
import { CopyPage } from "@/components/app/docs/copy-page";
import { DocColumns, DocCrumbs } from "@/components/app/docs/doc-layout";
import { DocRail, type TocItem } from "@/components/app/docs/doc-rail";
import { GuideShell } from "@/components/app/docs/guide-shell";
import { MotionPatterns } from "@/components/app/docs/motion-patterns";
import { messages } from "@/i18n/messages";
import { getTranslations } from "@/i18n/server";
import { loaderHead, pageMetadata } from "@/lib/head";
import { type HighlightedCode, highlight } from "@/lib/highlight";
import { SITE_URL } from "@/lib/site";
import { PageMessages } from "../../-pages/page-messages";

const PAGE_PATH = "/docs/motion-patterns";

const REDUCED_MOTION_SNIPPET = `const reduce = useReducedMotion();

const hidden = {
  opacity: 0,
  transform: reduce ? "none" : "translateY(8px)",
};

const visible = {
  opacity: 1,
  transform: "translateY(0px)",
};`;

const getMotionPatternsPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    const t = getTranslations("Pages.motionPatterns.meta");
    const metadata = pageMetadata({
      path: PAGE_PATH,
      title: t("title"),
      description: t("description"),
      ogDescription: t("ogDescription"),
      type: "article",
      types: { "text/markdown": `${PAGE_PATH}.md` },
    });
    const reducedMotionCode = await highlight(REDUCED_MOTION_SNIPPET, {
      lang: "tsx",
      filename: "reduced-motion.tsx",
    });
    return { metadata, messages: messages.Pages.motionPatterns, reducedMotionCode };
  });

export const Route = createFileRoute("/_site/docs/motion-patterns")({
  loader: () => getMotionPatternsPage(),
  head: loaderHead,
  component: function Page() {
    const data = Route.useLoaderData();
    return (
      <PageMessages page="motionPatterns" messages={data.messages}>
        <MotionPatternsPage reducedMotionCode={data.reducedMotionCode} />
      </PageMessages>
    );
  },
});

function MotionPatternsPage({ reducedMotionCode }: { reducedMotionCode: HighlightedCode }) {
  const t = useTranslations("Pages.motionPatterns");
  const td = useTranslations("Docs");

  const toc: TocItem[] = [
    { id: "decision-framework", label: t("sections.decisionFramework.eyebrow") },
    { id: "motion-tokens", label: t("sections.motionTokens.eyebrow") },
    { id: "timing", label: t("sections.timing.eyebrow") },
    { id: "recipes", label: t("sections.recipes.eyebrow") },
    { id: "accessibility", label: t("sections.accessibility.eyebrow") },
  ];

  return (
    <GuideShell>
      <DocCrumbs
        items={[
          { name: td("component.home"), href: "/" },
          { name: t("meta.title") },
        ]}
      />
      <DocColumns railLabel={td("rail.label")} rail={<DocRail toc={toc} />}>
        <header id="overview" className="scroll-mt-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="font-sans text-[clamp(2rem,4vw,3.15rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance text-foreground">
              {t("header.title")}
            </h1>
            <CopyPage
              pageUrl={`${SITE_URL}${PAGE_PATH}`}
              markdownPath={`${PAGE_PATH}.md`}
            />
          </div>
          <p className="mt-3 max-w-[44em] text-pretty text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">
            {t("header.intro")}
          </p>
        </header>

        <MotionPatterns reducedMotionCode={reducedMotionCode} />
      </DocColumns>
    </GuideShell>
  );
}
