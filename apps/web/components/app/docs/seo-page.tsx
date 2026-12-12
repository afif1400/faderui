import { useFormatter, useTranslations } from "use-intl";
import { JsonLd } from "@/components/app/analytics/json-ld";
import { CodeBlock } from "@/components/app/docs/code-block";
import { ComponentCard } from "@/components/app/docs/component-card";
import { DocColumns, DocCrumbs, DocTitle, SECTION_HEADING } from "@/components/app/docs/doc-layout";
import { DocRail, type TocItem } from "@/components/app/docs/doc-rail";
import { AnchorHeading } from "@/components/app/docs/heading-anchor";
import { SeoPageCta } from "@/components/app/docs/seo-page-cta";
import { categoryPath } from "@/lib/component-paths";
import type { HighlightedCode } from "@/lib/highlight";
import { ogImagePath } from "@/lib/og-paths";
import { allComponents } from "@/lib/registry";
import { breadcrumbJsonLd, docsArticleJsonLd, faqJsonLd } from "@/lib/seo";
import { seoPagePath } from "@/lib/seo-pages";
import type { SeoPage as SeoPageData, SeoPageKind } from "@/lib/seo-pages/types";

export function sectionId(heading: string) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Body of a guides landing page.
 * `codes` holds each section's highlighted code sample by section index
 * (null when the section has none), from the page's server function.
 */
export function SeoPage({
  kind,
  page,
  codes = [],
}: {
  kind: SeoPageKind;
  page: SeoPageData;
  codes?: (HighlightedCode | null)[];
}) {
  const t = useTranslations("Docs.article");
  const td = useTranslations("Docs");
  const format = useFormatter();
  const path = seoPagePath(kind, page.slug);
  const components = page.components.flatMap((slug) => {
    const component = allComponents().find((item) => item.slug === slug);
    return component ? [component] : [];
  });
  // Browse the section most of the page's components come from.
  const categoryCounts = new Map<string, number>();
  for (const component of components) {
    const slug = component.category.slug;
    categoryCounts.set(slug, (categoryCounts.get(slug) ?? 0) + 1);
  }
  const browseCategory =
    [...categoryCounts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "components";
  const cta = {
    browseHref: categoryPath(browseCategory),
  };

  const toc: TocItem[] = [
    ...page.sections.map((section) => ({
      id: sectionId(section.heading),
      label: section.heading,
    })),
    ...(components.length ? [{ id: "components", label: t("components") }] : []),
    { id: "faq", label: t("faq") },
  ];

  return (
    <div className="site-wrap pt-6 pb-16">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Fader UI", path: "/" },
            { name: page.heading, path },
          ]),
          docsArticleJsonLd({
            path,
            headline: page.title,
            description: page.description,
            image: ogImagePath("guide", page.slug),
            datePublished: page.publishedAt,
            dateModified: page.updatedAt,
          }),
          faqJsonLd(path, page.faq),
        ]}
      />
      <DocCrumbs
        items={[
          { name: td("component.home"), href: "/" },
          { name: td(`seoIndex.${kind}.heading`), href: `/${kind}` },
          { name: page.heading },
        ]}
      />
      <DocColumns railLabel={td("rail.label")} rail={<DocRail toc={toc} />}>
        <article className="min-w-0">
          <DocTitle title={page.heading} summary={page.intro}>
            <SeoPageCta layout="inline" {...cta} />
          </DocTitle>

          <div>
            {page.sections.map((section, index) => {
              const id = sectionId(section.heading);
              return (
                <section key={section.heading} id={id} className="mt-14 scroll-mt-24">
                  <AnchorHeading section={id} headingClassName={SECTION_HEADING}>
                    {section.heading}
                  </AnchorHeading>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="mt-3 max-w-[44em] leading-7 text-muted-foreground">
                      {paragraph}
                    </p>
                  ))}
                  {section.list?.length ? (
                    <ul className="mt-3 max-w-[44em] list-disc space-y-1.5 pl-5 leading-7 text-muted-foreground">
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                  {section.table ? (
                    <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
                      <table className="w-full min-w-[40rem] text-left text-sm">
                        <thead className="border-b border-border bg-surface-2/60 text-foreground">
                          <tr>
                            {section.table.columns.map((column) => (
                              <th key={column} scope="col" className="px-4 py-3 font-medium">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-muted-foreground">
                          {section.table.rows.map(([head, ...cells]) => (
                            <tr key={head}>
                              <th scope="row" className="px-4 py-3 align-top font-medium text-foreground">
                                {head}
                              </th>
                              {cells.map((cell, cellIndex) => (
                                // biome-ignore lint/suspicious/noArrayIndexKey: cells are fixed columns
                                <td key={cellIndex} className="px-4 py-3 align-top">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                  {codes[index] ? (
                    <div className="mt-4">
                      <CodeBlock {...codes[index]} />
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>

          {components.length ? (
            <section id="components" className="mt-14 scroll-mt-24 border-t border-border pt-10">
              <AnchorHeading section="components" headingClassName={SECTION_HEADING}>
                {t("components")}
              </AnchorHeading>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {components.map((component) => (
                  <ComponentCard
                    key={component.slug}
                    categorySlug={component.category.slug}
                    slug={component.slug}
                    name={component.name}
                    description={component.description}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section id="faq" className="mt-14 scroll-mt-24 border-t border-border pt-10">
            <AnchorHeading section="faq" headingClassName={SECTION_HEADING}>
              {t("faq")}
            </AnchorHeading>
            <dl className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
              {page.faq.map((item) => (
                <div key={item.question} className="p-5">
                  <dt className="font-medium text-foreground">{item.question}</dt>
                  <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <SeoPageCta layout="card" {...cta} className="mt-14" />

          <p className="mt-10 text-xs text-ink-3">
            {t.rich("updated", {
              time: () => (
                <time dateTime={page.updatedAt}>
                  {format.dateTime(new Date(`${page.updatedAt}T00:00:00Z`), {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })}
                </time>
              ),
            })}
          </p>
        </article>
      </DocColumns>
    </div>
  );
}
