/** Top-level documentation sections. */
export const TOP_LEVEL_CATEGORIES = ["components", "micro-interactions", "sounds"];

/** The top-level section a path is in, if any. */
export function topLevelCategory(pathname: string) {
  return TOP_LEVEL_CATEGORIES.find((slug) => within(pathname, categoryPath(slug)));
}

export function isTopLevelPath(pathname: string) {
  return topLevelCategory(pathname) !== undefined;
}

/** Public documentation routes. All v1 sections live at the site root. */
export function categoryPath(category: string) {
  return `/${category}`;
}

export function componentPath(category: string, slug: string) {
  return `${categoryPath(category)}/${slug}`;
}

const DOCS_ROOTS = ["/docs", "/themes", "/playground", "/changelog", "/guides"];

/** Pages with the list of docs beside them: the docs, and the tools and news that go with them. */
export function isDocsPath(pathname: string) {
  return DOCS_ROOTS.some((root) => within(pathname, root));
}

/** Whether a page is `href` or below it. */
export function within(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
