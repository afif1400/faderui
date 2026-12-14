"use client";

import { type ReactNode, useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { DOC_FOCUS } from "@/components/app/docs/doc-layout";
import { InstallLine } from "@/components/app/landing/home/install-line";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

export function RailCard({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-border bg-card p-4", className)}>
      <h2 className="mb-3 font-sans text-xs font-medium tracking-[0.02em] text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * The docs rail: smart-truncated install command with one-click copy and the
 * page's sections with the active heading highlighted.
 */
export function DocRail({
  install,
  toc,
}: {
  install?: { slug: string };
  toc: TocItem[];
}) {
  const t = useTranslations("Docs.rail");

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
      {install ? (
        <RailCard title={t("install")}>
          <InstallLine
            slug={install.slug}
            className="h-11 gap-1.5 rounded-full bg-background pr-0.75 pl-5 text-[11px] sm:gap-1.5 sm:pl-5 sm:text-[11px]"
          />
          <p className="mt-2.5 text-xs leading-relaxed text-ink-3">{t("installNote")}</p>
        </RailCard>
      ) : null}
      {toc.length > 1 ? <OnThisPage items={toc} /> : null}
    </div>
  );
}

function OnThisPage({ items }: { items: TocItem[] }) {
  const t = useTranslations("Docs.rail");
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    for (const item of items) {
      const section = document.getElementById(item.id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label={t("onThisPage")} className="hidden lg:block">
      <RailCard title={t("onThisPage")}>
        <ul className="grid gap-0.5 border-l border-border">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={item.id === active ? "location" : undefined}
                className={cn(
                  "-ml-px block rounded-r-md border-l-2 border-transparent px-3 py-1.5 text-[13px] text-ink-3 transition-colors duration-150 hover:text-foreground",
                  "aria-[current]:border-foreground aria-[current]:font-medium aria-[current]:text-foreground",
                  DOC_FOCUS,
                )}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </RailCard>
    </nav>
  );
}
