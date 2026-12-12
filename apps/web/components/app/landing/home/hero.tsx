import { ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { Link } from "@/lib/navigation";
import { findCategory, INSTALLABLE_COUNT } from "@/lib/registry";
import { HeroHeadline } from "./hero-headline";
import { InstallLine } from "./install-line";
import { LandingButton } from "./landing-button";
import { WRAP } from "./section-heading";

const COMPONENT_COUNT = findCategory("components")?.components.length ?? 55;
const MICRO_COUNT = findCategory("micro-interactions")?.components.length ?? 14;
const SOUND_COUNT = findCategory("sounds")?.components.length ?? 28;

function WorksWithStrip({ label }: { label: string }) {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px] text-ink-3">
      <span>{label}</span>
      <span aria-hidden="true" className="hidden h-3.5 w-px bg-border-strong sm:block" />
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-2.5 font-medium tracking-[-0.01em] text-foreground/75">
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
 * Clean monochrome hero: crisp Geist positioning, real inventory counts,
 * primary browse + CLI install controls, and a monochrome stack bar directly
 * above the interactive showcase.
 */
export function Hero() {
  const t = useTranslations("Landing.hero");
  return (
    <section className={`${WRAP} pt-10 pb-8 sm:pt-14 sm:pb-10`}>
      <Link
        href="/docs/ai-agents"
        className="mb-5 inline-flex h-7 items-center gap-2 rounded-full border border-border bg-card pr-3 pl-1 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="inline-flex h-[18px] items-center rounded-full border border-border-strong bg-surface-2 px-2 text-[10.5px] font-medium text-foreground">
          {t("eyebrowBadge")}
        </span>
        <span>{t("eyebrowText", { count: INSTALLABLE_COUNT })}</span>
      </Link>

      <HeroHeadline>
        {t.rich("headline", {
          line: (chunks) => <span className="hero-settle block">{chunks}</span>,
          last: (chunks) => <span className="hero-settle block">{chunks}</span>,
        })}
      </HeroHeadline>

      <div className="mt-5 flex flex-col justify-between gap-5 lg:mt-6 lg:flex-row lg:items-end lg:gap-10">
        <p className="max-w-[46ch] text-pretty text-[15.5px] leading-[1.6] text-muted-foreground sm:text-[16.5px]">
          {t.rich("lede", {
            components: COMPONENT_COUNT,
            micro: MICRO_COUNT,
            sounds: SOUND_COUNT,
            strong: (chunks) => <strong className="font-medium text-foreground">{chunks}</strong>,
          })}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <LandingButton href="/components">
            <span>{t("browse")}</span>
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </LandingButton>
          <InstallLine
            slug="slider"
            copyAriaLabel={t("copyInstall")}
            className="h-10 w-full rounded-lg bg-card text-xs sm:w-[24rem]"
          />
        </div>
      </div>

      <WorksWithStrip label={t("worksWith")} />
    </section>
  );
}
