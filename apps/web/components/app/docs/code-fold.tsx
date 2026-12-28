"use client";

import { ChevronDown } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { cn } from "@/lib/utils";

/** Up to this many lines are shown as they are, so folding always hides a good part. */
const FEW = 18;

/** Long code, folded to its first lines until someone wants the rest. */
export function CodeFold({ lines, children }: { lines: number; children: ReactNode }) {
  const t = useTranslations("Docs.code");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  if (lines <= FEW) return children;

  const toggle = () => {
    // Folded from deep inside, its first lines come back into sight.
    if (open && (box.current?.getBoundingClientRect().top ?? 0) < 0) box.current?.scrollIntoView({ behavior: "instant" });
    setOpen(!open);
  };
  return (
    <div ref={box} className={cn("relative scroll-mt-28", !open && "max-h-84 overflow-hidden")}>
      {children}
      <div
        className={cn(
          "pointer-events-none inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-card via-card/90 to-transparent",
          open ? "sticky" : "absolute",
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className={cn(
            "pointer-events-auto flex cursor-pointer items-end justify-center gap-1.5 px-6 pb-4 font-sans text-[14px] font-medium focus-visible:-outline-offset-2",
            open ? "h-14" : "h-24 w-full",
          )}
        >
          {open ? t("less") : t("all", { count: lines })}
          <ChevronDown aria-hidden="true" className={cn("mb-0.5 size-4", open && "rotate-180")} />
        </button>
      </div>
    </div>
  );
}
