import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { INSTALLABLE_COUNT } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { LandingButton } from "./landing-button";
import { SECTION_GAP, WRAP } from "./section-heading";

/** Quiet monochrome closing band directly above the footer. */
export function ClosingBand() {
  const t = useTranslations("Landing.closing");
  return (
    <section aria-labelledby="closing-heading" className={cn(WRAP, SECTION_GAP)}>
      <div className="flex flex-col items-start justify-between gap-6 border-t border-border pt-12 sm:pt-16 lg:flex-row lg:items-end">
        <div className="max-w-[34rem]">
          <h2
            id="closing-heading"
            className="text-balance font-sans text-[clamp(1.75rem,3vw,2.4rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-foreground"
          >
            {t("title")}
          </h2>
          <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted-foreground">
            {t("body", { count: INSTALLABLE_COUNT })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LandingButton href="/components">
            <span>{t("browse")}</span>
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </LandingButton>
          <LandingButton variant="outline" href="/docs/getting-started">
            {t("docs")}
          </LandingButton>
          <a
            href="https://github.com/afif1400/faderui"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-10 items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("github")}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
