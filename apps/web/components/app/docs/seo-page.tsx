import { useFormatter, useTranslations } from "use-intl";
import { JsonLd } from "@/components/app/analytics/json-ld";
import { CodeBlock } from "@/components/app/docs/code-block";
import { DocPage, DocRow, DocRows, DocTable } from "@/components/app/docs/doc-page";
import { TEXT_LINK } from "@/components/app/docs/text-link";
import { categoryPath, componentPath } from "@/lib/component-paths";
import type { HighlightedCode } from "@/lib/highlight";
import { Link } from "@/lib/navigation";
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
  const format = useFormatter();
  const path = seoPagePath(kind, page.slug);
  const components = page.components.flatMap((slug) => allComponents().find((item) => item.slug === slug) ?? []);

  return (
    <>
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
      <DocPage
        title={page.heading}
        line={page.intro}
        parts={[
          ...page.sections.map((section, index) => ({
            id: sectionId(section.heading),
            title: section.heading,
            body: (
              <>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.list?.length ? (
                  <ul className="max-w-[44em] list-disc space-y-1.5 pl-5 leading-relaxed text-muted-foreground">
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                {section.table ? <DocTable {...section.table} /> : null}
                {codes[index] ? <CodeBlock {...codes[index]} /> : null}
              </>
            ),
          })),
          ...(components.length
            ? [
                {
                  id: "components",
                  title: t("components"),
                  body: (
                    <DocRows>
                      {components.map(({ slug, name, description, category }) => (
                        <DocRow key={slug} name={name} href={componentPath(category.slug, slug)}>
                          {description}
                        </DocRow>
                      ))}
                    </DocRows>
                  ),
                },
              ]
            : []),
          {
            id: "faq",
            title: t("faq"),
            body: (
              <dl className="divide-y divide-border border-y border-border">
                {page.faq.map((item) => (
                  <div key={item.question} className="py-5">
                    <dt className="font-medium">{item.question}</dt>
                    <dd className="mt-1.5 max-w-[44em] text-[15px] leading-relaxed text-muted-foreground">{item.answer}</dd>
                  </div>
                ))}
              </dl>
            ),
          },
        ]}
      >
        <p className="mt-14 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t border-border pt-6 text-[15px] text-muted-foreground">
          <Link href={categoryPath("components")} className={TEXT_LINK}>
            {t("browse")}
          </Link>
          <span className="text-ink-3">
            {t.rich("updated", {
              time: () => (
                <time dateTime={page.updatedAt}>
                  {format.dateTime(new Date(`${page.updatedAt}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}
                </time>
              ),
            })}
          </span>
        </p>
      </DocPage>
    </>
  );
}
