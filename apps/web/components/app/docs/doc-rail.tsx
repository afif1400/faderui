"use client";

import { type ReactNode, useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { DOC_FOCUS } from "@/components/app/docs/doc-layout";
import { installCommandText } from "@/components/app/docs/install-command";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

function RailCard({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-[18px] border border-border bg-card p-4", className)}>
      <h2 className="mb-3 font-sans text-[13px] font-semibold text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The docs rail: the install command with a copy button and the page's
 * sections with the one in view marked.
 */
export function DocRail({
  install,
  toc,
}: {
  install?: { slug: string };
  toc: TocItem[];
}) {
  const t = useTranslations("Docs.rail");
  const command = install ? installCommandText(install.slug) : null;

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
      {command ? (
        <RailCard title={t("install")}>
          <div className="flex h-11 min-w-0 items-center gap-2 rounded-xl border border-border bg-background pr-1 pl-3">
            <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
              {command}
            </code>
            <CopyButton text={command} />
          </div>
          <p className="mt-2.5 text-[12.5px] text-ink-3">{t("installNote")}</p>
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
    // The section crossing a line a little above the middle of the window.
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
        <ul className="grid gap-0.5">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={item.id === active ? "location" : undefined}
                className={cn(
                  "block rounded-r-lg border-l-2 border-transparent px-2.5 py-1.5 text-[13.5px] text-ink-3 transition-colors duration-150 hover:bg-surface-2 hover:text-foreground",
                  "aria-[current]:border-accent aria-[current]:text-foreground",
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
