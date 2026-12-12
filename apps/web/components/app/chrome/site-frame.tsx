"use client";

import type { ReactNode } from "react";
import { PageTransition } from "@/components/app/chrome/page-transition";
import { SiteFooter } from "@/components/app/chrome/site-footer";
import { ThreeColumnLayout } from "@/components/app/chrome/three-column-layout";
import { categoryPath, isDocsPath } from "@/lib/component-paths";
import { usePathname } from "@/lib/navigation";

/** Galleries that read as standalone pages, so they frame themselves and end with the site footer. */
const FULL_WIDTH_PAGES = new Set([
  categoryPath("components"),
  categoryPath("micro-interactions"),
  categoryPath("sounds"),
]);

/**
 * The frame around a page. Docs pages get a centred column and draw their own
 * rail where they have one. Standalone catalog pages frame themselves.
 */
export function SiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (!isDocsPath(pathname)) {
    return <PageTransition>{children}</PageTransition>;
  }

  if (FULL_WIDTH_PAGES.has(pathname)) {
    return (
      <>
        <PageTransition>{children}</PageTransition>
        <SiteFooter />
      </>
    );
  }

  return (
    <ThreeColumnLayout>
      <PageTransition>{children}</PageTransition>
    </ThreeColumnLayout>
  );
}
