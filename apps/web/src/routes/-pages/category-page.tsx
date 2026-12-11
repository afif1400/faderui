import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useTranslations } from "use-intl";
import { JsonLd, type JsonLdSchema } from "@/components/app/analytics/json-ld";
import { SoundGallery } from "@/components/app/docs/sound-gallery";
import { TileFrame } from "@/components/app/landing/home/live-tile";
import { WRAP } from "@/components/app/landing/home/section-heading";
import { categoryTiles } from "@/components/app/landing/home/wall-picks";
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

/** Links to every other section. */
function CategoryLinks({ current }: { current: string }) {
  const t = useTranslations("Landing.category");
  return (
    <nav aria-label={t("others")} className="mt-7">
      <ul className="flex flex-wrap gap-1.5">
        {registry
          .filter((category) => category.slug !== current)
          .map((category) => (
            <li key={category.slug}>
              <Link
                href={categoryPath(category.slug)}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {category.name}
                <span className="text-xs text-ink-3">{category.components.length}</span>
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}

/**
 * A category page: the section's name in large type, links to the other v1
 * sections, then every component as a live tile (or the sound gallery for Sounds).
 */
export function CategoryPage({ data }: { data: CategoryPageData }) {
  const t = useTranslations("Docs.category");
  const { slug, name, contentKey: key, newComponents, components } = data;
  const all = [...newComponents, ...components];

  return (
    <div className={cn(WRAP, "pt-8 pb-20 sm:pt-14 sm:pb-28")}>
      <JsonLd data={data.jsonLd} />
      <header>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h1 className="text-balance font-display text-[clamp(2.75rem,6vw,5rem)] leading-[0.95] tracking-[-0.03em] [font-variation-settings:'wdth'_108,'wght'_780]">
            {name}
          </h1>
          <p className="text-sm text-ink-3">{t(`${key}.count`, { count: all.length })}</p>
        </div>
        <p className="mt-4 max-w-[44em] text-pretty text-base text-muted-foreground sm:text-[17px]">
          {t(`${key}.description`)}
        </p>
        <CategoryLinks current={slug} />
      </header>

      {slug === "sounds" ? (
        <SoundGallery components={all} />
      ) : all.length ? (
        <TileFrame tiles={categoryTiles(slug, all)} roomy className="mt-10" />
      ) : null}
    </div>
  );
}
