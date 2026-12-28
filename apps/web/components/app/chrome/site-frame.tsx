"use client";

import type { ReactNode } from "react";
import { DocsList } from "@/components/app/chrome/docs-list";
import { LibraryList } from "@/components/app/chrome/library-list";
import { PageTransition } from "@/components/app/chrome/page-transition";
import { WithSideList } from "@/components/app/chrome/side-list";
import { SiteFooter } from "@/components/app/chrome/site-footer";
import { isDocsPath, isTopLevelPath } from "@/lib/component-paths";
import { usePathname } from "@/lib/navigation";

/**
 * The frame around a page. The library and the docs each have the list of their
 * pages beside them, which stays as you go from one to the next. The home page
 * stands alone and sets its own widths. Every page ends with the site footer.
 */
export function SiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const list = isTopLevelPath(pathname) ? <LibraryList /> : isDocsPath(pathname) ? <DocsList /> : null;
  const page = <PageTransition>{children}</PageTransition>;
  const alone = pathname === "/" ? page : <div className="site-wrap">{page}</div>;
  return (
    <>
      {list ? <WithSideList list={list}>{page}</WithSideList> : alone}
      <SiteFooter />
    </>
  );
}
