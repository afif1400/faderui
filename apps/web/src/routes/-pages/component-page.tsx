import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useRef } from "react";
import { useFormatter, useTranslations } from "use-intl";
import { JsonLd, type JsonLdSchema } from "@/components/app/analytics/json-ld";
import { CodeTabs } from "@/components/app/docs/code-tabs";
import { CopyPage } from "@/components/app/docs/copy-page";
import { ForAi } from "@/components/app/docs/for-ai";
import { Install } from "@/components/app/docs/install";
import { PagePager } from "@/components/app/docs/page-pager";
import { PropsSheet } from "@/components/app/docs/props-sheet";
import { SheetRow } from "@/components/app/docs/sheet-row";
import { Stage } from "@/components/app/docs/stage";
import { TEXT_LINK } from "@/components/app/docs/text-link";
import { PageTitle } from "@/components/app/page-title";
import { getPreview, previews } from "@/components/previews";
import { getTranslations } from "@/i18n/server";
import { componentAbout } from "@/lib/component-about";
import { componentDates } from "@/lib/component-dates";
import { categoryPath, componentPath } from "@/lib/component-paths";
import { componentSeo } from "@/lib/component-seo";
import { componentSummaries } from "@/lib/component-summaries";
import { codeName } from "@/lib/library-groups";
import { Link } from "@/lib/navigation";
import { getComponentProps, getReferencedTypes } from "@/lib/props-extractor";
import { propsView } from "@/lib/props-view";
import { findCategory, findComponent } from "@/lib/registry";
import {
  breadcrumbJsonLd,
  componentJsonLd,
  componentKeywords,
  relatedComponents,
} from "@/lib/seo";
import { pageUrlFor } from "@/lib/signature";
import { soundApiDocs } from "@/lib/sound-api-docs";
import { sourceBundle, sourceRef } from "@/lib/source-bundle";
import { preloadVisibleSources, prepareSources } from "@/lib/source-file-fn";
import { CreditLink } from "./component-page/credit-link";
import { CreditSummary } from "./component-page/credit-summary";
import { ExampleBlock } from "./component-page/example-block";
import { componentMetadata } from "./component-page/metadata";
import type {
  ComponentPageInput,
  CreditGroup,
  ExampleData,
  SourceView,
} from "./component-page/types";

/**
 * Everything a component page shows that needs the repository or Shiki:
 * sources, usage files, props docs and the manual install files. Runs at
 * build time; client navigation fetches the result as static JSON.
 */
export const getComponentPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .validator((input: ComponentPageInput) => input)
  .handler(async ({ data: { category, slug } }) => {
    const cat = findCategory(category);
    const comp = findComponent(category, slug);
    if (!cat || !comp) return null;

    const t = getTranslations("Docs.component");
    const seo = componentSeo[comp.slug];
    const title = seo?.title ?? t("seoTitle", { name: comp.name });
    const description =
      seo?.description ?? t("metaDescription", { description: comp.description });
    const catName = cat.name;
    const pageUrl = pageUrlFor(cat.slug, comp.slug);

    const examples: ExampleData[] = [];
    const examplesShareSource =
      (comp.examples?.length ?? 0) > 1 &&
      new Set(comp.examples?.map((example) => example.file)).size === 1;
    for (const [index, example] of (comp.examples ?? []).entries()) {
      const usageFile = example.usageFile ?? example.previewFile;
      const showApi = !examplesShareSource || index === (comp.examples?.length ?? 0) - 1;
      const [usage, bundle] = await Promise.all([
        sourceRef(usageFile),
        sourceBundle({
          category: cat.slug,
          installSlug: example.installSlug ?? comp.slug,
          mainFile: example.file,
          pageUrl,
        }),
      ]);
      examples.push({
        example,
        usage,
        bundle,
        // `components/ui/like-button.tsx` is about `LikeButton`, whatever the example is called.
        props: propsView(showApi ? getComponentProps(example.file) : [], codeName(example.file.replace(/^.*\/|\.tsx$/g, ""))),
      });
    }

    let main: SourceView | null = null;
    if (!comp.examples?.length) {
      const usageFile = comp.usageFile ?? `components/previews/${category}/${slug}.preview.tsx`;
      const [usage, bundle] = await Promise.all([
        sourceRef(usageFile),
        sourceBundle({ category: cat.slug, installSlug: comp.slug, mainFile: comp.file, pageUrl }),
      ]);
      main = { usage, bundle };
    }
    const hasVariantInstallCommands = examples.some(({ example }) => example.installSlug);
    // The page-level install: the main component, or the one component its
    // examples share.
    const manual = hasVariantInstallCommands
      ? null
      : (main?.bundle ??
        (await sourceBundle({ category: cat.slug, installSlug: comp.slug, mainFile: comp.file, pageUrl })));
    await prepareSources([
      ...examples.flatMap(({ usage, bundle }) => [usage, ...bundle.files]),
      ...(main ? [main.usage, ...main.bundle.files] : []),
      ...(manual ? manual.files : []),
    ]);

    const related = relatedComponents(cat.slug, comp.slug, 4);

    // One contributor for every example: credit them once, under the title.
    const exampleCredits = comp.examples?.map((example) => example.credit) ?? [];
    const sharedCredit =
      exampleCredits.length > 0 &&
      exampleCredits.every((credit) => credit && credit.url === exampleCredits[0]?.url)
        ? exampleCredits[0]
        : undefined;
    const pageCredit = comp.credit ?? sharedCredit;
    const creditGroups: CreditGroup[] = pageCredit
      ? []
      : Object.values(
          (comp.examples ?? []).reduce<Record<string, CreditGroup>>((groups, example) => {
            if (!example.credit) return groups;
            const key = example.credit.url;
            groups[key] ??= { credit: example.credit, examples: [] };
            groups[key].examples.push(example);
            return groups;
          }, {}),
        );

    const jsonLd: JsonLdSchema[] = [
      breadcrumbJsonLd([
        { name: "Fader UI", path: "/" },
        { name: catName, path: categoryPath(cat.slug) },
        { name: comp.name, path: componentPath(cat.slug, comp.slug) },
      ]),
      componentJsonLd(cat, comp, { headline: title, description }),
    ];

    return {
      metadata: componentMetadata({
        catSlug: cat.slug,
        comp,
        keywords: componentKeywords(cat, comp),
        title,
        description,
        imageAlt: t("ogImageAlt", { name: comp.name }),
      }),
      jsonLd,
      catSlug: cat.slug,
      catName,
      comp,
      englishName: comp.name,
      summary: componentSummaries[comp.slug] ?? null,
      examples,
      sharedCredit: Boolean(sharedCredit),
      pageCredit: pageCredit ?? null,
      creditGroups,
      main,
      manual,
      hasVariantInstallCommands,
      props: comp.examples?.length
        ? null
        : cat.slug === "sounds"
          ? propsView(soundApiDocs(comp.slug))
          : propsView(
              [
                ...getComponentProps(comp.file),
                // Object types the props refer to, such as a list's item shape.
                ...getReferencedTypes(comp.file).map(({ name, fields }) => ({
                  displayName: name,
                  props: fields.map((field) => ({ ...field, defaultValue: null })),
                })),
              ],
              codeName(comp.slug),
            ),
      related,
      accessibility: componentAbout[comp.slug]?.accessibility ?? null,
      updatedAt: componentDates(cat.slug, comp.slug).updatedAt,
    };
  });

export type ComponentPageData = NonNullable<Awaited<ReturnType<typeof getComponentPage>>>;

/** Loader for every route that renders a component page. */
export async function loadComponentPage(input: ComponentPageInput) {
  // The built site stores data for real pages only, so a wrong address stops here.
  const comp = findComponent(input.category, input.slug);
  if (!comp) throw notFound();
  // The demos' code comes with the page. Asked for at the first draw, it leaves the stage empty for a moment.
  const demos = comp.examples?.length ? comp.examples.map((example) => example.previewKey) : [`${input.category}/${input.slug}`];
  const [data] = await Promise.all([getComponentPage({ data: input }), ...demos.map((key) => previews[key]?.preload())]);
  if (!data) throw notFound();
  await preloadVisibleSources([...data.examples, ...(data.main ? [data.main] : [])]);
  return data;
}

export function ComponentPage({ data }: { data: ComponentPageData }) {
  const t = useTranslations("Docs.component");
  const { comp, catSlug, pageCredit, creditGroups } = data;
  const stage = useRef<HTMLDivElement>(null);
  const Preview = data.main ? getPreview(catSlug, comp.slug) : undefined;

  return (
    <div className="pb-16">
      <JsonLd data={data.jsonLd} />
      <PageTitle
        title={comp.name}
        line={data.summary}
        action={
          <CopyPage
            pageUrl={pageUrlFor(catSlug, comp.slug)}
            markdownPath={`${componentPath(catSlug, comp.slug)}.md`}
          />
        }
      >
        {pageCredit ? (
          <CreditLink credit={pageCredit} className="mt-4" />
        ) : creditGroups.length ? (
          <CreditSummary groups={creditGroups} className="mt-4" />
        ) : null}
      </PageTitle>

      {data.main ? (
        <section id="preview" aria-labelledby="preview-title" className="mt-9 scroll-mt-20">
          {/* Not seen: it stands above the headings some components have of their own. */}
          <h2 id="preview-title" className="sr-only">{t("preview")}</h2>
          <Stage ref={stage}>{Preview ? <Preview /> : null}</Stage>
        </section>
      ) : null}
      {data.examples.map((example) => (
        <ExampleBlock key={example.example.slug} data={example} showCredit={!data.sharedCredit} />
      ))}

      <div className="mt-8 [&>section:first-child]:border-t-0">
        {data.hasVariantInstallCommands ? null : (
          <SheetRow id="install" label={t("install")}>
            <Install slug={comp.slug} manual={data.manual} />
          </SheetRow>
        )}
        {data.main ? (
          <SheetRow id="code" label={t("code")}>
            <CodeTabs {...data.main} />
          </SheetRow>
        ) : null}
        {comp.guide ? (
          <SheetRow id="composition" label={t("howItWorks")}>
            <p className="max-w-[42em] text-[15px] leading-relaxed text-pretty text-muted-foreground">{comp.guide.introduction}</p>
            <pre className="mt-4 overflow-x-auto rounded-[16px] bg-card p-5 font-mono text-[13px] leading-[1.7]">
              <code>{comp.guide.composition.tree}</code>
            </pre>
          </SheetRow>
        ) : null}
        {data.accessibility ? (
          <SheetRow id="accessibility" label={t("forPeople")}>
            <p className="max-w-[42em] text-[15px] leading-relaxed text-pretty text-muted-foreground">{data.accessibility}</p>
          </SheetRow>
        ) : null}
        {data.main && catSlug !== "sounds" ? (
          <SheetRow id="agents" label={t("forAi")}>
            <ForAi stage={stage} />
          </SheetRow>
        ) : null}
        {data.props ? <PropsSheet id="api-reference" view={data.props} /> : null}
        {data.related.length ? (
          <SheetRow id="related-components" label={t("related")}>
            <ul className="-my-1.5 flex flex-wrap gap-x-7">
              {data.related.map((item) => (
                <li key={`${item.category}/${item.slug}`}>
                  <Link
                    href={componentPath(item.category, item.slug)}
                    prefetch={false}
                    className={`${TEXT_LINK} flex h-8 items-center text-[15px] pointer-coarse:h-10`}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </SheetRow>
        ) : null}
      </div>
      <PagePager category={catSlug} slug={comp.slug} />
      <Updated date={data.updatedAt} />
    </div>
  );
}

/** The date the component last changed, under the page. */
export function Updated({ date }: { date: string }) {
  const t = useTranslations("Docs.component");
  const format = useFormatter();
  return (
    <p className="mt-10 text-[13px] text-ink-3">
      {t.rich("updated", {
        date: format.dateTime(new Date(`${date}T00:00:00Z`), {
          dateStyle: "medium",
          timeZone: "UTC",
        }),
        time: (chunks) => <time dateTime={date}>{chunks}</time>,
      })}
    </p>
  );
}
