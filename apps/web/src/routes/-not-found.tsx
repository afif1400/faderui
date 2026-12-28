import { useTranslations } from "use-intl";
import { PageTitle } from "@/components/app/page-title";
import { Link } from "@/lib/navigation";

/** Head tags for a not-found page: its title, description and noindex. */
export function notFoundMeta(text: { title: string; description: string } | undefined) {
  return [
    ...(text
      ? [{ title: `${text.title} · Fader UI` }, { name: "description", content: text.description }]
      : []),
    { name: "robots", content: "noindex" },
  ];
}

/** The page for an address that leads nowhere: the same top as every page, and two ways on. */
export function NotFoundPage() {
  const t = useTranslations("Chrome.notFound");
  return (
    <div className="min-h-[56dvh]">
      <PageTitle title={t("title")} line={t("description")} />
      <div className="mt-8 flex flex-wrap items-center gap-2">
        <Link
          href="/components"
          className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 pointer-coarse:h-10"
        >
          {t("browseLabel")}
        </Link>
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-full bg-surface-2 px-4 text-sm font-medium transition-colors hover:bg-surface-3 pointer-coarse:h-10"
        >
          {t("homeLabel")}
        </Link>
      </div>
    </div>
  );
}
