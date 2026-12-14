import { ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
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

/** Clean v1 404 page using site tokens and motion transitions. */
export function NotFoundPage() {
  const t = useTranslations("Chrome.notFound");
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-14rem)] w-full max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <span className="rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-xs font-medium tracking-widest text-muted-foreground">
        404
      </span>
      <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-muted-foreground">
        {t("description")}
      </p>
      {/* On touch screens both links keep the 40 px hit area they had before moving to the 36 px scale. */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="relative inline-flex h-9 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-xs any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-x-0 any-pointer-coarse:before:-inset-y-0.5 transition-[background-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)] hover:bg-primary/90 active:scale-(--press-scale)"
        >
          {t("homeLabel")}
        </Link>
        <Link
          href="/components"
          className="relative inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground shadow-xs any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-x-0 any-pointer-coarse:before:-inset-y-0.75 transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)] hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale)"
        >
          {t("browseLabel")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
