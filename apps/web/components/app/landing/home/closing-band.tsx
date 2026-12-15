import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { INSTALLABLE_COUNT } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { InstallLine } from "./install-line";
import { LandingButton } from "./landing-button";
import { SECTION_GAP, WRAP } from "./section-heading";

/** Sculpted atmospheric closing vessel crowning the site footer. */
export function ClosingBand() {
  const t = useTranslations("Landing.closing");
  return (
    <section aria-labelledby="closing-heading" className={cn(WRAP, SECTION_GAP)}>
      <div className="fader-cta-vessel relative overflow-hidden rounded-[26px] px-6 py-12 text-center sm:rounded-[32px] sm:px-12 sm:py-16 lg:py-20">
        <div aria-hidden="true" className="fader-ticks mx-auto mb-8 max-w-[32rem]" />

        <p className="mb-3 font-mono text-[11.5px] font-medium tracking-[0.12em] text-[var(--home-accent-ink)] uppercase">
          {t("eyebrow")}
        </p>

        <h2
          id="closing-heading"
          className="fader-display-ink mx-auto max-w-[20ch] text-balance font-sans text-[clamp(2rem,4.2vw,3.35rem)] leading-[1.03] font-semibold tracking-[-0.045em]"
        >
          {t("title")}
        </h2>

        <p className="mx-auto mt-4 max-w-[46ch] text-pretty text-[15.5px] leading-relaxed text-muted-foreground sm:text-[16.5px]">
          {t("body", { count: INSTALLABLE_COUNT })}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <LandingButton
            href="/components"
            className="h-11 rounded-full px-5 shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_12px_30px_-10px_rgb(0_0_0/0.45)]"
          >
            <span>{t("browse")}</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </LandingButton>
          <LandingButton
            variant="outline"
            href="/docs/getting-started"
            className="h-11 rounded-full bg-background/60 px-5 backdrop-blur-sm"
          >
            {t("docs")}
          </LandingButton>
          <a
            href="https://github.com/afif1400/faderui"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-11 items-center gap-1 rounded-full px-5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{t("github")}</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </div>

        <div className="mx-auto mt-6 max-w-[26rem]">
          <InstallLine
            slug="slider"
            copyAriaLabel={t("copyInstall")}
            className="h-11 w-full rounded-full border-border-strong/70 bg-background/75 text-xs backdrop-blur-md"
          />
        </div>
      </div>
    </section>
  );
}
