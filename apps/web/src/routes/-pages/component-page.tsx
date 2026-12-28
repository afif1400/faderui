import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useFormatter, useTranslations } from "use-intl";
import { JsonLd, type JsonLdSchema } from "@/components/app/analytics/json-ld";
import { ComponentGuide } from "@/components/app/docs/component-guide";
import { CopyPage } from "@/components/app/docs/copy-page";
import { DocColumns, DocCrumbs, DocSection, DocTag, DocTitle } from "@/components/app/docs/doc-layout";
import { DocRail, type TocItem } from "@/components/app/docs/doc-rail";
import { KeepInMind } from "@/components/app/docs/keep-in-mind";
import { NewBadge } from "@/components/app/docs/new-badge";
import { PagePager, pagerNeighbors } from "@/components/app/docs/page-pager";
import { PreviewCard } from "@/components/app/docs/preview-card";
import { PropsTable } from "@/components/app/docs/props-table";
import { type RelatedItem, RelatedSection } from "@/components/app/docs/related-section";
import { getPreview } from "@/components/previews";
import { getTranslations } from "@/i18n/server";
import { componentAbout } from "@/lib/component-about";
import { componentDates } from "@/lib/component-dates";
import { categoryPath, componentPath } from "@/lib/component-paths";
import { componentSeo } from "@/lib/component-seo";
import { componentSummaries } from "@/lib/component-summaries";
import { getComponentProps, getReferencedTypes } from "@/lib/props-extractor";
import { BLOCK_CATEGORIES, findCategory, findComponent } from "@/lib/registry";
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
        propsDocs: showApi ? getComponentProps(example.file) : [],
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

    const related: RelatedItem[] = relatedComponents(cat.slug, comp.slug, 4);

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
      propsDocs: comp.examples?.length
        ? []
        : cat.slug === "sounds"
          ? soundApiDocs(comp.slug)
          : [
              ...getComponentProps(comp.file),
              // Object types the props refer to, such as a list's item shape.
              ...getReferencedTypes(comp.file).map(({ name, fields }) => ({
                displayName: name,
                props: fields.map((field) => ({ ...field, defaultValue: null })),
              })),
            ],
      related,
      accessibility: componentAbout[comp.slug]?.accessibility ?? null,
      updatedAt: componentDates(cat.slug, comp.slug).updatedAt,
    };
  });

export type ComponentPageData = NonNullable<Awaited<ReturnType<typeof getComponentPage>>>;

/** Loader for every route that renders a component page. */
export async function loadComponentPage(input: ComponentPageInput) {
  // The built site stores data for real pages only, so a wrong address stops here.
  if (!findComponent(input.category, input.slug)) throw notFound();
  const data = await getComponentPage({ data: input });
  if (!data) throw notFound();
  await preloadVisibleSources([...data.examples, ...(data.main ? [data.main] : [])]);
  return data;
}

export function ComponentPage({ data }: { data: ComponentPageData }) {
  const t = useTranslations("Docs.component");
  const tr = useTranslations("Docs.rail");
  const { comp, catSlug, pageCredit, creditGroups } = data;
  const { prev, next } = pagerNeighbors(catSlug, comp.slug);
  const pageInstall = data.hasVariantInstallCommands
    ? undefined
    : { slug: comp.slug, manual: data.manual };
  const Preview = data.main ? getPreview(catSlug, comp.slug) : undefined;

  const toc: TocItem[] = [
    ...data.examples.map(({ example }) => ({ id: example.slug, label: example.name })),
    ...(data.main ? [{ id: "preview", label: t("preview") }] : []),
    ...(comp.guide
      ? [
          { id: "composition", label: t("composition") },
          { id: "behavior", label: t("howItWorks") },
        ]
      : []),
    ...(data.accessibility ? [{ id: "accessibility", label: t("accessibility") }] : []),
    ...(data.propsDocs.length ? [{ id: "api-reference", label: t("props") }] : []),
    ...(data.related.length ? [{ id: "related-components", label: t("relatedComponents") }] : []),
  ];

  return (
    <div className="min-w-0">
      <JsonLd data={data.jsonLd} />
      <DocCrumbs
        items={[
          { name: t("home"), href: "/" },
          { name: data.catName, href: categoryPath(catSlug) },
          { name: comp.name },
        ]}
        prev={prev}
        next={next}
      />
      <DocColumns
        railLabel={tr("label")}
        rail={
          <DocRail
            install={pageInstall ? { slug: comp.slug } : undefined}
            toc={toc}
          />
        }
      >
        <DocTitle
          title={comp.name}
          summary={data.summary}
          action={
            <CopyPage
              pageUrl={pageUrlFor(catSlug, comp.slug)}
              markdownPath={`${componentPath(catSlug, comp.slug)}.md`}
            />
          }
        >
          <DocTag>{data.catName}</DocTag>
          {comp.badge === "new" ? <NewBadge launchedAt={comp.launchedAt} /> : null}
          {pageCredit ? (
            <CreditLink credit={pageCredit} />
          ) : creditGroups.length ? (
            <CreditSummary groups={creditGroups} />
          ) : null}
        </DocTitle>

        {data.examples.map((example, index) => (
          <ExampleBlock
            key={example.example.slug}
            data={example}
            showCredit={!data.sharedCredit}
            first={index === 0}
            pageInstall={pageInstall}
          />
        ))}
        {data.main ? (
          <section id="preview" className="mt-8 scroll-mt-24">
            <PreviewCard
              stageId="preview-stage"
              minHeight="min-h-[340px]"
              preview={Preview ? <Preview /> : null}
              title={t("preview")}
              install={pageInstall}
              {...data.main}
            />
          </section>
        ) : null}

        {comp.guide ? <ComponentGuide guide={comp.guide} /> : null}

        {data.accessibility ? (
          <DocSection
            id="accessibility"
            title={t("accessibility")}
            intro={<p className="leading-7">{data.accessibility}</p>}
          />
        ) : null}

        {data.propsDocs.length ? (
          <DocSection id="api-reference" title={t("props")}>
            <PropsTable docs={data.propsDocs} idPrefix="api-reference" />
          </DocSection>
        ) : null}

        <RelatedSection related={data.related} />

        {BLOCK_CATEGORIES.includes(catSlug) ? <KeepInMind /> : null}
        <Updated date={data.updatedAt} />
        <PagePager prev={prev} next={next} />
      </DocColumns>
    </div>
  );
}

/** The date the component last changed, under the page. */
export function Updated({ date }: { date: string }) {
  const t = useTranslations("Docs.component");
  const format = useFormatter();
  return (
    <p className="mt-12 text-[13px] text-ink-3">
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
