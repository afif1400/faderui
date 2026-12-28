import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { useTranslations } from "use-intl";
import { JsonLd, type JsonLdSchema } from "@/components/app/analytics/json-ld";
import { Gallery } from "@/components/app/library/gallery";
import { GroupLine } from "@/components/app/library/group-line";
import { SoundSheet } from "@/components/app/library/sounds";
import { PageTitle } from "@/components/app/page-title";
import { getTranslations } from "@/i18n/server";
import { categoryPath } from "@/lib/component-paths";
import { pageMetadata } from "@/lib/head";
import { groupsOf } from "@/lib/library-groups";
import { ogImagePath } from "@/lib/og-paths";
import { findCategory } from "@/lib/registry";
import { breadcrumbJsonLd, categoryJsonLd } from "@/lib/seo";

/** Copy per category in messages Library.shelf and Docs.category; unknown categories read as components. */
const CONTENT_KEYS = ["components", "micro-interactions", "sounds"] as const;
type ContentKey = (typeof CONTENT_KEYS)[number];

function contentKey(slug: string): ContentKey {
  return CONTENT_KEYS.find((key) => key === slug) ?? "components";
}

type CategoryPageInput = { category: string };

/** A category page's metadata and JSON-LD. Its items come with the site's own code. */
export const getCategoryPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .validator((input: CategoryPageInput) => input)
  .handler(async ({ data: { category } }) => {
    const cat = findCategory(category);
    if (!cat) return null;

    const t = getTranslations("Docs.category");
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
        `${cat.name} components`,
        "React motion components",
        "free motion components",
        "open source motion components",
        "Tailwind CSS components",
        "shadcn-compatible components",
        "shadcn registry",
        "Fader UI",
        ...cat.components.map((comp) => comp.name),
      ],
    });

    const jsonLd: JsonLdSchema[] = [
      breadcrumbJsonLd([
        { name: "Fader UI", path: "/" },
        { name: cat.name, path },
      ]),
      categoryJsonLd(cat),
    ];

    return { metadata, jsonLd, slug: cat.slug, contentKey: key };
  });

export type CategoryPageData = NonNullable<Awaited<ReturnType<typeof getCategoryPage>>>;

/** Loader for the category listing routes. */
export async function loadCategoryPage(input: CategoryPageInput) {
  const data = await getCategoryPage({ data: input });
  if (!data) throw notFound();
  return data;
}

/** One shelf of the library: every item on it at work, by group. The list of all of them is beside it. */
export function CategoryPage({ data }: { data: CategoryPageData }) {
  const t = useTranslations("Library.shelf");
  const names = useTranslations("Chrome.pages");
  const { slug, contentKey: key } = data;
  const groups = groupsOf(slug);
  return (
    <>
      <JsonLd data={data.jsonLd} />
      <PageTitle title={names(key)} line={t(`${key}.line`)} />
      {groups.length > 1 ? (
        <GroupLine groups={groups} more={key === "components" ? ["micro-interactions", "sounds"] : undefined} />
      ) : null}
      {key === "sounds" ? <SoundSheet /> : <Gallery groups={groups} />}
    </>
  );
}
