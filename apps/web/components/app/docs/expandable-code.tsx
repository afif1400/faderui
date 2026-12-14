"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { cn } from "@/lib/utils";

export function ExpandableCode({ children }: { children: React.ReactNode }) {
  const t = useTranslations("Docs");
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState<boolean | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const checkHeight = () => {
      if (el.scrollHeight > 320) {
        setCanExpand(true);
      } else {
        setCanExpand(false);
      }
    };

    const observer = new ResizeObserver(checkHeight);
    observer.observe(el);
    checkHeight(); // Initial check

    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative">
      <div
        ref={contentRef}
        className={cn(
          "transition-[max-height] duration-300 ease-fader-out",
          expanded
            ? "max-h-[640px] overflow-auto"
            : canExpand === false
              ? "max-h-none"
              : "max-h-[320px] overflow-hidden",
        )}
      >
        {children}
      </div>
      {!expanded && canExpand && (
        <div className="absolute bottom-0 left-0 right-0 flex h-32 items-end justify-center bg-gradient-to-t from-background to-transparent pb-4">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex h-8 items-center rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {t("expandCode")}
          </button>
        </div>
      )}
    </div>
  );
}
