import { ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { LandingButton } from "@/components/app/landing/home/landing-button";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/**
 * The way in from a guide page: the free components. `inline` is a link row under the intro; `card` closes the page.
 */
export function SeoPageCta({
  layout,
  browseHref,
  className,
}: {
  layout: "inline" | "card";
  browseHref: string;
  className?: string;
}) {
  const t = useTranslations("Docs.article");

  if (layout === "inline") {
    return (
      <p className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-sm", className)}>
        <Link
          href={browseHref}
          className="group inline-flex items-center gap-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          {t("browse")}
          <ArrowRight
            aria-hidden="true"
            className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </p>
    );
  }

  return (
    <section
      aria-labelledby="seo-page-cta"
      className={cn("rounded-2xl border border-border bg-card p-5 sm:p-6", className)}
    >
      <h2 id="seo-page-cta" className="text-base font-medium text-foreground">
        {t("ctaHeading")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("ctaBody")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <LandingButton href={browseHref}>
          {t("browse")}
          <ArrowRight aria-hidden="true" />
        </LandingButton>
      </div>
    </section>
  );
}
