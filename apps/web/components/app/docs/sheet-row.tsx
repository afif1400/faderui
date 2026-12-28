import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One line of a sheet: what it is on the left, the thing itself on the right. */
export function SheetRow({ id, label, children, className }: {
  id?: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "grid scroll-mt-20 grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-3 border-t border-border py-7 md:grid-cols-[8.5rem_minmax(0,1fr)]",
        className,
      )}
    >
      <h2 className="text-[15px] font-medium tracking-[-0.01em]">{label}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A choice of a few as plain words: the classes for the row and for one word, on our tabs or segmented control. */
export const WORDS = "gap-5 border-0 bg-transparent p-0";
export const WORD = "h-8 rounded-sm px-0 text-[14px] text-ink-3 pointer-coarse:h-10";
