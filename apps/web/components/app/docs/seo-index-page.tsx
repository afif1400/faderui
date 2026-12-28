import { useTranslations } from "use-intl";
import { DocRow, DocRows } from "@/components/app/docs/doc-page";
import { PageTitle } from "@/components/app/page-title";
import { seoPagePath, seoPages } from "@/lib/seo-pages";
import type { SeoPageKind } from "@/lib/seo-pages/types";

/** The /guides list, newest first. */
export function SeoIndexPage({ kind }: { kind: SeoPageKind }) {
  const t = useTranslations(`Docs.seoIndex.${kind}`);
  const pages = [...seoPages(kind)].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return (
    <>
      <PageTitle title={t("heading")} line={t("intro")} />
      {pages.length ? (
        <div className="mt-10">
          <DocRows>
            {pages.map((page) => (
              <DocRow key={page.slug} name={page.heading} href={seoPagePath(kind, page.slug)}>
                {page.description}
              </DocRow>
            ))}
          </DocRows>
        </div>
      ) : null}
    </>
  );
}
