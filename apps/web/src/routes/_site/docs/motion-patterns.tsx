import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { MotionPatterns } from "@/components/app/docs/motion-patterns";
import { MOTION_RECIPES, type MotionRecipe } from "@/components/app/docs/motion-recipes";
import { messages } from "@/i18n/messages";
import { getTranslations } from "@/i18n/server";
import { loaderHead, pageMetadata } from "@/lib/head";
import { highlight } from "@/lib/highlight";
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
    const [reducedMotion, ...recipes] = await Promise.all([
      highlight(REDUCED_MOTION_SNIPPET),
      ...(Object.keys(MOTION_RECIPES) as MotionRecipe[]).map(async (recipe) => ({
        recipe,
        code: await highlight(MOTION_RECIPES[recipe]),
      })),
    ]);
    return { metadata, messages: messages.Pages.motionPatterns, code: { reducedMotion, recipes } };
  });

export const Route = createFileRoute("/_site/docs/motion-patterns")({
  loader: () => getMotionPatternsPage(),
  head: loaderHead,
  component: function Page() {
    const data = Route.useLoaderData();
    return (
      <PageMessages page="motionPatterns" messages={data.messages}>
        <MotionPatterns path={PAGE_PATH} code={data.code} />
      </PageMessages>
    );
  },
});
