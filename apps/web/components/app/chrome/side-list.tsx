import type { ReactNode } from "react";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** One line of a side list. The page you are on has a fader's cap beside it. */
export function SideLink({ href, current, count, children }: {
  href: string;
  current: boolean;
  /** How many things are behind it. */
  count?: number;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      aria-current={current ? "page" : undefined}
      className={cn(
        "relative flex h-8 items-center rounded-md text-sm tracking-[-0.006em] text-muted-foreground transition-colors hover:text-foreground pointer-coarse:h-10 pointer-coarse:text-base",
        "before:absolute before:-left-4 before:h-4 before:w-[5px] before:rounded-[2px] before:bg-foreground before:opacity-0",
        "aria-[current]:font-medium aria-[current]:text-foreground aria-[current]:before:opacity-100",
      )}
    >
      <span className="truncate">{children}</span>
      {count === undefined ? null : (
        <span className="ml-2 text-[13px] font-normal text-ink-3 tabular-nums">{count}</span>
      )}
    </Link>
  );
}

/** A side list and the page beside it. The list stays in place while the page scrolls. */
export function WithSideList({ list, children }: { list: ReactNode; children: ReactNode }) {
  return (
    <div className="site-wrap grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-x-16">
      <div className="hidden lg:block">
        <div className="sticky top-16 h-[calc(100dvh-4rem)] pt-8">{list}</div>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
