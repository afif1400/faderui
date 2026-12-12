import { ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { Link } from "@/lib/navigation";
import { seoPagePath, seoPages } from "@/lib/seo-pages";
import type { SeoPageKind } from "@/lib/seo-pages/types";

/** The /guides list: one card per landing page, newest first. */
export function SeoIndexPage({ kind }: { kind: SeoPageKind }) {
  const t = useTranslations(`Docs.seoIndex.${kind}`);
  const pages = [...seoPages(kind)].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return (
    <div className="site-wrap pt-8 pb-20 sm:pt-14 sm:pb-28">
      <header className="max-w-2xl">
        <h1 className="font-sans text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance text-foreground">
          {t("heading")}
        </h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
          {t("intro")}
        </p>
      </header>
      <ul className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {pages.map((page) => (
          <li key={page.slug} className="flex">
            <Link
              href={seoPagePath(kind, page.slug)}
              className="group flex w-full flex-col rounded-2xl border border-border bg-card p-5 outline-none transition-colors hover:border-border-strong hover:bg-surface-2/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="flex items-start gap-2 text-[15px] font-semibold text-foreground">
                <span className="min-w-0 flex-1">{page.heading}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:group-hover:translate-none"
                />
              </span>
              <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {page.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
