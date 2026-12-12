import { useTranslations } from "use-intl";
import { INSTALLABLE_COUNT } from "@/lib/registry";
import { HeroHeadline } from "./hero-headline";
import { InstallLine } from "./install-line";
import { LandingButton } from "./landing-button";
import { WRAP } from "./section-heading";

/**
 * Quiet, architectural typographic hero: two calm display lines whose width
 * axis responds to the Speed fader, paired with one single-sentence pitch and
 * two clean controls directly above the live exhibition gallery.
 */
export function Hero() {
  const t = useTranslations("Landing.hero");
  return (
    <section className={`${WRAP} pt-10 pb-8 sm:pt-14 sm:pb-10`}>
      <HeroHeadline>
        {t.rich("headline", {
          line: (chunks) => <span className="hero-settle block leading-[1.02]">{chunks}</span>,
          last: (chunks) => <span className="hero-settle block leading-[1.02]">{chunks}</span>,
        })}
      </HeroHeadline>

      <div className="mt-6 flex flex-col justify-between gap-5 lg:mt-8 lg:flex-row lg:items-end lg:gap-10">
        <p className="max-w-[40ch] text-pretty text-[15.5px] leading-relaxed text-muted-foreground sm:text-[17px]">
          {t.rich("lede", {
            count: INSTALLABLE_COUNT,
            uisdk: (chunks) => (
              <a
                href="https://ui-sdk.dev"
                target="_blank"
                rel="noreferrer noopener"
                className="text-foreground underline decoration-border-strong underline-offset-[3px] transition-colors hover:decoration-foreground"
              >
                {chunks}
              </a>
            ),
          })}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <LandingButton href="/components">{t("browse")}</LandingButton>
          <InstallLine
            slug="switch"
            className="h-10 w-full rounded-lg bg-card text-xs sm:w-[25rem]"
          />
        </div>
      </div>

      <p className="mt-5 font-mono text-[11.5px] tracking-[0.01em] text-ink-3">
        {t("stack")}
      </p>
    </section>
  );
}
