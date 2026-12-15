import { ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { Link } from "@/lib/navigation";
import { findCategory, INSTALLABLE_COUNT } from "@/lib/registry";
import { HeroStage } from "./hero-stage";
import { InstallLine } from "./install-line";
import { LandingButton } from "./landing-button";
import { WRAP } from "./section-heading";

const COMPONENT_COUNT = findCategory("components")?.components.length ?? 66;
const MICRO_COUNT = findCategory("micro-interactions")?.components.length ?? 20;
const SOUND_COUNT = findCategory("sounds")?.components.length ?? 28;

function WorksWithStrip({ label }: { label: string }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[13px] text-muted-foreground sm:mt-10">
      <span className="text-ink-3">{label}</span>
      <span aria-hidden="true" className="hidden h-3.5 w-px bg-border-strong sm:block" />
      <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 font-medium tracking-[-0.01em] text-foreground/80">
        <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="opacity-85"
          >
            <path d="M12 2a10 10 0 1 0 6.4 17.68L9.65 8.15v7.6H8.2V6.5h1.68l9.12 12A9.97 9.97 0 0 0 22 12a10 10 0 0 0-10-10Zm2.6 10.65 1.45 1.9V6.5h-1.45v6.15Z" />
          </svg>
          <span>Next.js</span>
        </li>
        <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className="opacity-85"
          >
            <circle cx="12" cy="12" r="2" fill="currentColor" />
            <ellipse cx="12" cy="12" rx="9.5" ry="4" />
            <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(120 12 12)" />
          </svg>
          <span>React 19</span>
        </li>
        <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <svg
            aria-hidden="true"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="opacity-85"
          >
            <path d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C13.39 10.84 14.53 12 17 12c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.16 14.47 6 12 6Zm-5 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C8.39 16.84 9.53 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.16 9.47 12 7 12Z" />
          </svg>
          <span>Tailwind v4</span>
        </li>
        <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            className="opacity-85"
          >
            <line x1="19" y1="5" x2="5" y2="19" />
            <line x1="18" y1="12" x2="12" y2="18" />
          </svg>
          <span>shadcn/ui</span>
        </li>
        <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="opacity-85"
          >
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M9 9h6v6H9z" />
          </svg>
          <span>UI SDK</span>
        </li>
        <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="opacity-85"
          >
            <path d="M12 3v18" />
            <path d="M5 8l7-5 7 5" />
            <path d="M5 16l7 5 7-5" />
          </svg>
          <span>MCP</span>
        </li>
      </ul>
    </div>
  );
}

/**
 * Centered editorial hero framed in overhead studio lighting, leading directly
 * into a dominant, sculpted live Fader UI studio console above the fold.
 */
export function Hero() {
  const t = useTranslations("Landing.hero");
  return (
    <section className="relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="fader-hero-backdrop pointer-events-none absolute inset-x-0 -top-24 h-[46rem]"
      />

      <div className={`${WRAP} relative pt-8 pb-4 sm:pt-10`}>
        <div className="mx-auto flex max-w-[66rem] flex-col items-center text-center">
          <Link
            href="/docs/ai-agents"
            className="mb-4 inline-flex min-h-7 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-border-strong/75 bg-card/85 px-3 py-1 text-[11.5px] text-muted-foreground shadow-xs backdrop-blur-md transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:mb-5 sm:text-xs"
          >
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-success shadow-[0_0_8px_var(--success)]"
            />
            <span className="font-medium text-foreground">{t("eyebrowBadge")}</span>
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <span>{t("eyebrowText", { count: INSTALLABLE_COUNT })}</span>
          </Link>

          <h1 className="fader-display-ink text-balance font-sans text-[clamp(2.2rem,8.4vw,3.05rem)] leading-[1.03] font-semibold tracking-[-0.045em] sm:text-[clamp(2.9rem,4.7vw,4.05rem)]">
            {t.rich("headline", {
              line: (chunks) => <span className="hero-settle block">{chunks}</span>,
              last: (chunks) => <span className="hero-settle block">{chunks}</span>,
            })}
          </h1>

          <p className="mt-4 max-w-[54ch] text-pretty text-[15px] leading-[1.6] text-muted-foreground sm:mt-4 sm:text-[16.5px]">
            {t.rich("lede", {
              components: COMPONENT_COUNT,
              micro: MICRO_COUNT,
              sounds: SOUND_COUNT,
              strong: (chunks) => <strong className="font-medium text-foreground">{chunks}</strong>,
            })}
          </p>

          <div className="mt-5 flex w-full flex-col items-center justify-center gap-2.5 sm:mt-6 sm:w-auto sm:flex-row">
            <LandingButton
              href="/components"
              className="h-11 w-full rounded-full px-5 shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_12px_30px_-10px_rgb(0_0_0/0.45)] sm:w-auto"
            >
              <span>{t("browse")}</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </LandingButton>
            <InstallLine
              slug="slider"
              copyAriaLabel={t("copyInstall")}
              className="h-11 w-full rounded-full border-border-strong/70 bg-card/85 text-xs backdrop-blur-md sm:w-[24.5rem]"
            />
          </div>
        </div>

        <HeroStage />
        <WorksWithStrip label={t("worksWith")} />
      </div>
    </section>
  );
}
