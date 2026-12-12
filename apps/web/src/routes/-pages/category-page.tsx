import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useTranslations } from "use-intl";
import { JsonLd, type JsonLdSchema } from "@/components/app/analytics/json-ld";
import { CategoryCatalog } from "@/components/app/docs/category-catalog";
import { SoundGallery } from "@/components/app/docs/sound-gallery";
import { WRAP } from "@/components/app/landing/home/section-heading";
import { getTranslations } from "@/i18n/server";
import { categoryPath } from "@/lib/component-paths";
import { isComponentNew } from "@/lib/component-status";
import { pageMetadata } from "@/lib/head";
import { Link } from "@/lib/navigation";
import { ogImagePath } from "@/lib/og-paths";
import { findCategory, registry } from "@/lib/registry";
import { breadcrumbJsonLd, categoryJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";

/** Copy per category in messages Docs.category; unknown categories read as components. */
const CONTENT_KEYS = ["components", "micro-interactions", "sounds"] as const;
type ContentKey = (typeof CONTENT_KEYS)[number];

function contentKey(slug: string): ContentKey {
  return CONTENT_KEYS.find((key) => key === slug) ?? "components";
}

type CategoryPageInput = { category: string };

/**
 * A category listing: cards, metadata and JSON-LD.
 */
export const getCategoryPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .validator((input: CategoryPageInput) => input)
  .handler(async ({ data: { category } }) => {
    const rawCat = findCategory(category);
    if (!rawCat) return null;

    const t = getTranslations("Docs.category");
    const cat = {
      ...rawCat,
      components: rawCat.components.map(({ guide: _guide, ...comp }) => comp),
    };
    const key = contentKey(cat.slug);
    const title = t(`${key}.title`);
    const description = t(`${key}.description`);
    const path = categoryPath(cat.slug);

    const metadata = pageMetadata({
      path,
      title,
      description,
      image: ogImagePath("category", cat.slug),
      imageAlt: t("ogImageAlt", { name: cat.name }),
      types: { "text/markdown": `${path}.md`, "application/json": "/registry.json" },
      keywords: [
        `${rawCat.name} components`,
        "React motion components",
        "free motion components",
        "open source motion components",
        "Tailwind CSS components",
        "shadcn-compatible components",
        "shadcn registry",
        "Fader UI",
        ...rawCat.components.map((comp) => comp.name),
      ],
    });

    const jsonLd: JsonLdSchema[] = [
      breadcrumbJsonLd([
        { name: "Fader UI", path: "/" },
        { name: cat.name, path },
      ]),
      categoryJsonLd(rawCat),
    ];

    const now = Date.now();
    return {
      metadata,
      jsonLd,
      slug: cat.slug,
      name: cat.name,
      contentKey: key,
      newComponents: cat.components.filter((comp) => isComponentNew(comp, now)),
      components: cat.components.filter((comp) => !isComponentNew(comp, now)),
    };
  });

export type CategoryPageData = NonNullable<Awaited<ReturnType<typeof getCategoryPage>>>;

/** Loader for the category listing routes. */
export async function loadCategoryPage(input: CategoryPageInput) {
  const data = await getCategoryPage({ data: input });
  if (!data) throw notFound();
  return data;
}

/** Category tabs across all three v1 sections, marking the active page. */
function CategoryLinks({ current }: { current: string }) {
  const t = useTranslations("Landing.category");
  return (
    <nav aria-label={t("others")} className="mt-6">
      <ul className="flex flex-wrap gap-1.5">
        {registry.map((category) => {
          const active = category.slug === current;
          return (
            <li key={category.slug}>
              <Link
                href={categoryPath(category.slug)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-8.5 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-border-strong bg-surface-2 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                <span>{category.name}</span>
                <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                  {category.components.length}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * A category page: crisp Geist header, section navigation, then either the
 * interactive Web Audio Soundboard or the filterable flush hairline gallery.
 */
export function CategoryPage({ data }: { data: CategoryPageData }) {
  const t = useTranslations("Docs.category");
  const { slug, name, contentKey: key, newComponents, components } = data;
  const all = [...newComponents, ...components];

  return (
    <div className={cn(WRAP, "pt-10 pb-20 sm:pt-14 sm:pb-28")}>
      <JsonLd data={data.jsonLd} />
      <header>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h1 className="text-balance font-sans text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-foreground">
            {name}
          </h1>
          <p className="font-mono text-xs text-ink-3 tabular-nums">
            {t(`${key}.count`, { count: all.length })}
          </p>
        </div>
        <p className="mt-3 max-w-[46em] text-pretty text-[15.5px] leading-relaxed text-muted-foreground sm:text-base">
          {t(`${key}.description`)}
        </p>
        <CategoryLinks current={slug} />
      </header>

      {slug === "sounds" ? (
        <SoundGallery components={all} />
      ) : all.length ? (
        <CategoryCatalog slug={slug} components={all} />
      ) : null}
    </div>
  );
}
