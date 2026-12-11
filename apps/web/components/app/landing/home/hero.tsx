import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { Link } from "@/lib/navigation";
import { INSTALLABLE_COUNT, registry } from "@/lib/registry";
import { MCP_ENDPOINT, SITE_URL } from "@/lib/site";
import { HeroHeadline } from "./hero-headline";
import { InstallLine } from "./install-line";
import { LandingButton } from "./landing-button";
import { WRAP } from "./section-heading";

/** Interactive controls verified in `agent-coverage.test.tsx` (all categories except synthesized sounds). */
const INTERACTIVE_COUNT = registry
  .filter((category) => category.slug !== "sounds")
  .reduce((total, category) => total + category.components.length, 0);

/** Prompt copied by "Copy for your agent" — gives coding agents the skill, registry, and MCP in one paste. */
const AGENT_PROMPT = `Read ${SITE_URL}/skill.md (or run \`npx skills add afif1400/faderui --skill faderui\`) to find and install Fader UI components, micro-interactions, and sounds via \`npx shadcn@latest add ${SITE_URL}/r/<slug>.json\` or the MCP server at ${MCP_ENDPOINT}.`;

/**
 * The home hero: the headline, which settles from condensed to its set width
 * once on load (`.hero-settle` in globals.css) and then follows the fader,
 * the pitch, one install command and two buttons. The wall of live
 * components and its fader sit directly under it: they are what the hero
 * shows.
 */
export function Hero() {
  const t = useTranslations("Landing.hero");
  return (
    <section className={`${WRAP} pt-12 text-center sm:pt-[4.5rem]`}>
      <HeroHeadline>
        {t.rich("headline", {
          // Wraps naturally on narrow phones; stays locked to two crisp lines from md up.
          line: (chunks) => <span className="hero-settle block md:inline md:whitespace-nowrap">{chunks}</span>,
          last: (chunks) => <span className="hero-settle block md:whitespace-nowrap">{chunks}</span>,
        })}
      </HeroHeadline>
      <p className="mx-auto mt-6 max-w-[40em] text-pretty text-[16.5px] leading-[1.6] text-muted-foreground sm:mt-7 sm:text-lg">
        {t.rich("lede", {
          count: INSTALLABLE_COUNT,
          strong: (chunks) => <strong className="font-semibold text-foreground">{chunks}</strong>,
          uisdk: (chunks) => (
            <a
              href="https://ui-sdk.dev"
              target="_blank"
              rel="noreferrer noopener"
              className="font-medium text-foreground underline decoration-border-strong underline-offset-[3px] transition-colors hover:decoration-accent"
            >
              {chunks}
            </a>
          ),
        })}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <InstallLine slug="switch" className="w-full max-w-[25.5rem] text-left" />
        {/* Below lg the command takes its own row, so the two buttons stay together. */}
        <span aria-hidden="true" className="basis-full lg:hidden" />
        <LandingButton href="/components">{t("browse")}</LandingButton>
        <LandingButton href="/docs/getting-started" variant="outline">
          {t("getStarted")}
        </LandingButton>
      </div>
      <div className="mt-5 flex justify-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-border-strong/70 bg-surface-1/90 py-1.5 pr-2 pl-3.5 shadow-xs">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-fader-accent" />
            <span>{t("copyForAgent")}</span>
          </span>
          <a
            href="/skill.md"
            className="rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          >
            /skill.md
          </a>
          <CopyButton
            text={AGENT_PROMPT}
            label="Copy prompt"
            className="h-7 rounded-full border border-border bg-background px-2.5 text-xs font-medium text-foreground shadow-none hover:border-fader-accent/50 hover:bg-surface-2"
          />
        </div>
      </div>
      <p className="mx-auto mt-4 max-w-[46em] text-sm text-ink-3">
        {t.rich("agentNote", {
          interactiveCount: INTERACTIVE_COUNT,
          code: (chunks) => (
            <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.86em] text-foreground">
              {chunks}
            </code>
          ),
          link: (chunks) => (
            <Link
              href="/docs/ai-agents"
              className="text-muted-foreground underline decoration-border-strong underline-offset-[3px] hover:text-foreground"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
    </section>
  );
}
