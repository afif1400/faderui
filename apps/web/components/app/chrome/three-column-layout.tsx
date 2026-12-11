import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { DocsFooter } from "@/components/app/chrome/docs-footer";
import { cn } from "@/lib/utils";

/**
 * The docs grid, centred in the site's width: content, with an optional
 * sticky rail on each side. Only the playground uses the left one, for its
 * own list. Without rails the content takes the width.
 */
export function ThreeColumnLayout({
  leftSidebar,
  children,
  rightSidebar,
  className,
}: {
  leftSidebar?: ReactNode;
  children: ReactNode;
  rightSidebar?: ReactNode;
  className?: string;
}) {
  const t = useTranslations("Chrome.sidebar");
  return (
    <div
      className={cn(
        "site-wrap grid grid-cols-[minmax(0,1fr)] md:gap-6 xl:gap-12",
        leftSidebar && "md:grid-cols-[13rem_minmax(0,1fr)]",
        leftSidebar && rightSidebar && "xl:grid-cols-[13rem_minmax(0,1fr)_16rem]",
        !leftSidebar && rightSidebar && "xl:grid-cols-[minmax(0,1fr)_16rem]",
        className,
      )}
    >
      {leftSidebar ? (
        <div className="hidden min-w-0 md:block">
          <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto pt-6 pb-6 scrollbar-hide">
            {leftSidebar}
          </div>
        </div>
      ) : null}
      <div className="min-w-0 pt-6 pb-8">
        {children}
        <DocsFooter />
      </div>
      {rightSidebar ? (
        <aside aria-label={t("resources")} className="hidden min-w-0 pt-6 xl:block">
          {/* 24px under the 64px top bar. */}
          <div className="sticky top-22 z-10 max-h-[calc(100dvh-6.5rem)] overflow-y-auto pb-1 scrollbar-hide">
            {rightSidebar}
          </div>
        </aside>
      ) : null}
    </div>
  );
}
