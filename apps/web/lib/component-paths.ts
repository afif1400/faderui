/** Top-level documentation sections. */
export const TOP_LEVEL_CATEGORIES = ["components", "micro-interactions", "sounds"];

/** The top-level section a path is in, if any. */
export function topLevelCategory(pathname: string) {
  return TOP_LEVEL_CATEGORIES.find((slug) => {
    const path = categoryPath(slug);
    return pathname === path || pathname.startsWith(`${path}/`);
  });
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

/** Pages framed as docs: a centred column and the slim footer. */
export function isDocsPath(pathname: string) {
  return pathname.startsWith("/docs") || isTopLevelPath(pathname);
}
