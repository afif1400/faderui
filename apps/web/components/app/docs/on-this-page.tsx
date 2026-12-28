"use client";

import { useTranslations } from "use-intl";
import { useSectionInView } from "@/components/app/use-section-in-view";

/** The parts of a page as links, with the one you are reading marked. It shows where there is room for a third column. */
export function OnThisPage({ parts }: { parts: { id: string; name: string }[] }) {
  const t = useTranslations("Docs");
  const at = useSectionInView(parts.map((part) => part.id));
  return (
    <nav
      aria-label={t("onThisPage")}
      className="scrollbar-hide hidden xl:sticky xl:top-24 xl:mt-16 xl:block xl:max-h-[calc(100dvh-8rem)] xl:overflow-y-auto"
    >
      <p className="flex h-8 items-center text-[13px] text-ink-3">{t("onThisPage")}</p>
      <ul>
        {parts.map(({ id, name }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={at === id ? "location" : undefined}
              className="block rounded-sm py-1.5 text-sm leading-5 text-muted-foreground transition-colors hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
