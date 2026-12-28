"use client";

import { elementOf } from "@ui-sdk/react/observe";
import { ArrowRight, Star } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { useTranslations } from "use-intl";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { AgentConfirm } from "@/components/ui/agent-confirm";
import { AgentCursor } from "@/components/ui/agent-cursor";
import { AgentStatusBar } from "@/components/ui/agent-status-bar";
import { Button } from "@/components/ui/button";
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Select, SelectContent, SelectTrigger } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { EASE_OUT_CSS } from "@/lib/ease";
import { findCategory } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { GLIDE_S, OldValue, PartName, REVEAL, SNAP_S, WeightFader } from "./hero-parts";
import { LandingButton } from "./landing-button";
import { type HeroAgent, type HeroFont, type HeroTheme, heroAllow, heroConfirm, useHeroAgent } from "./use-hero-agent";

const COMPONENT_COUNT = findCategory("components")?.components.length ?? 0;
const REPOSITORY = "https://github.com/afif1400/faderui";

const FONTS = ["geist", "mono", "serif"] as const;
const FONT_CLASSES: Record<HeroFont, string> = {
  geist: "font-sans",
  // Geist Mono sets wider, so the same line needs less air.
  mono: "font-mono text-[0.88em] tracking-[-0.08em]",
  serif: "font-serif tracking-[-0.03em]",
};

/** Name, label and control: the columns every row and the bar share. */
const COLUMNS = "md:grid-cols-[16.75rem_minmax(0,1fr)_auto] lg:grid-cols-[16.75rem_9.375rem_minmax(0,1fr)_auto]";
/** Text in a row. */
const ROW_TEXT = "text-[17px] font-medium tracking-[-0.012em] md:text-[19px]";
/** A value the AI set. Values a person set stay in ink. */
const BY_AI = "text-(color:--ai-ink) [--fader-accent-foreground:var(--on-ai)] [--fader-accent:var(--ai)]";

function Row({ name, slug, label, className, children }: {
  name: string;
  slug: string;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <li
      className={cn(
        "group/row grid min-h-15 grid-cols-[minmax(0,1fr)_auto] items-center border-t border-border md:min-h-[clamp(3.375rem,8.4vh,4.75rem)]",
        ROW_TEXT,
        COLUMNS,
        className,
      )}
    >
      {/* What it is for stands over its name, until there is room for a column of its own. */}
      <span className="min-w-0 max-lg:py-2">
        <span className="block leading-6 lg:hidden">{label}</span>
        <PartName name={name} slug={slug} />
      </span>
      <span className="hidden lg:block">{label}</span>
      {children}
    </li>
  );
}

/** Where a control sits in its row: at the end. */
const VALUE = "col-start-2 flex items-center justify-end gap-3.5 md:col-start-3 lg:col-start-4";

/** Ask, stop, answer, undo: one bar, made of the library's own two parts for it. */
function HeroBar({ hero }: { hero: HeroAgent }) {
  const t = useTranslations("Landing.hero.bar");
  const rows = useTranslations("Landing.hero.rows");
  const { asking, before, mine, phase, step, sound, theme } = hero;
  const bar = useRef<HTMLDivElement>(null);
  const holdsFocus = useRef(false);

  // The question takes the bar's place and gives it back. A keyboard user goes along.
  useEffect(() => {
    if (!holdsFocus.current) return;
    const part = asking ? "agent-confirm-banner" : "agent-status-bar";
    bar.current?.querySelector<HTMLElement>(`[data-slot="${part}"]`)?.focus({ preventScroll: true });
  }, [asking]);

  const changes = Object.keys(before).length;
  const working = phase === "working";
  const done = phase === "ready" && changes > 0;

  let activity: string | undefined;
  if (working) {
    activity = t("looking");
    if (step?.action === "press") activity = t("asking", { label: step.label ?? "" });
    else if (step) {
      const value = String(step.args[0]);
      activity = t("setting", {
        label: (step.label ?? "").toLowerCase(),
        value: value === "light" || value === "dark" ? rows(value) : value,
      });
    }
  }

  let rest = theme === "dark" ? t("lighter") : t("calmer");
  if (done) rest = t("changed", { count: changes });
  if (phase === "undone") {
    rest = t("undone");
    if (mine.length) rest = t("undoneKept");
    if (mine.length === 1 && mine[0] === "sound") rest = sound ? t("undoneSoundOn") : t("undoneSoundOff");
  }

  let action: ReactNode = null;
  if (done) {
    action = (
      <Button size="lg" className="px-6 text-base" onClick={(_event, { source }) => void hero.undo(source)}>
        {t("undo")}
      </Button>
    );
  } else if (phase === "ready") {
    action = (
      <SiteTooltip content={t("scripted")}>
        <Button
          size="lg"
          className="bg-(--ai) px-6 text-base text-(color:--on-ai) hover:bg-(--ai)/88"
          onClick={() => void hero.run()}
        >
          {t("ask")}
        </Button>
      </SiteTooltip>
    );
  }

  return (
    <div className={cn("grid items-center", "md:grid-cols-[16.75rem_minmax(0,1fr)]", ROW_TEXT)}>
      <PartName
        name={asking ? "AgentConfirm" : "AgentStatusBar"}
        slug={asking ? "agent-confirm" : "agent-status-bar"}
        className="max-md:hidden"
      />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notes whether focus is on the bar; each part handles its own press. */}
      <div
        ref={bar}
        // Which question fits depends on the theme, and the server can't know it.
        data-ready={theme ? "" : undefined}
        onFocus={() => {
          holdsFocus.current = true;
        }}
        onBlur={() => {
          holdsFocus.current = false;
        }}
        className="fader-ask min-w-0 rounded-[2rem] bg-surface-2"
      >
        {asking ? null : (
          <AgentStatusBar
            key={theme ? "live" : "server"}
            status={working ? "working" : done ? "done" : "idle"}
            activity={activity}
            onStop={hero.stop}
            labels={{ idle: rest, done: rest }}
            className="h-16 max-w-none gap-3.5 border-0 bg-transparent ps-5 pe-2.5 text-[length:inherit] shadow-none md:gap-4 md:ps-6.5"
          >
            {action}
          </AgentStatusBar>
        )}
        <AgentConfirm
          controller={heroConfirm}
          placement="inline"
          labels={{ allow: t("allow"), deny: t("deny") }}
        />
      </div>
    </div>
  );
}

/**
 * The first screen: the library as a list of components that set up this very
 * page, and one request to an AI that uses them. What it changes turns orange
 * and keeps the old value beside it, a press on a marked button asks first, and
 * one press takes the AI's part back.
 */
export function Hero() {
  const t = useTranslations("Landing.hero");
  const hero = useHeroAgent({ weight: t("rows.weight"), theme: t("rows.theme"), star: t("rows.star") });
  const { weight, theme, font, sound, soundKnown, before, panel } = hero;

  return (
    // The spacing gives way first, so that a laptop shows the whole screen down to the bar.
    <section className="site-wrap pt-3 pb-7 md:pt-[clamp(1.25rem,15vh-3.75rem,4.25rem)]">
      <div className="grid gap-x-10 gap-y-5 pb-4 md:pb-[clamp(1.25rem,13vh-3.5rem,3.625rem)] lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:items-end xl:grid-cols-[minmax(0,1fr)_20.5rem]">
        <h1
          className="text-[41px] leading-[1.04] tracking-[-0.045em] whitespace-nowrap text-foreground md:text-[clamp(3.375rem,5vw,4.5rem)]"
          // The one thing here that moves and isn't a transform: the weight is what the fader sets.
          style={{
            fontWeight: weight.value,
            transition: `font-weight ${weight.glides ? GLIDE_S : SNAP_S}s ${EASE_OUT_CSS}`,
          }}
        >
          <span className={FONT_CLASSES[font]}>
            {t.rich("headline", {
              line: (chunks) => <span className="block">{chunks}</span>,
              part: (chunks) => <span className="block md:inline">{chunks}</span>,
              ai: (chunks) => <span className="block text-(color:--ai) md:inline">{chunks}</span>,
            })}
          </span>
        </h1>
        <div>
          <p className="max-w-[23rem] text-[17px] leading-normal text-balance text-muted-foreground md:text-lg">
            {t("lede")}
          </p>
          <LandingButton href="/components" className="mt-4.5 h-11 px-6 text-base md:mt-5.5">
            {t("browse", { count: COMPONENT_COUNT })}
            <ArrowRight aria-hidden="true" />
          </LandingButton>
        </div>
      </div>

      <div ref={panel}>
        <ul aria-label={t("rows.label")} className="border-b border-border">
          <Row name="Slider" slug="slider" label={t("rows.weight")}>
            <span className={cn(VALUE, "row-start-1 h-8.5 md:h-auto md:w-26", before.weight !== undefined && BY_AI)}>
              <OldValue onPutBack={() => hero.changeWeight(before.weight ?? weight.value)}>
                {before.weight === undefined ? undefined : String(before.weight)}
              </OldValue>
              <RollingCounter
                aria-hidden="true"
                value={weight.value}
                className="text-[length:inherit] font-medium tracking-[-0.012em] text-inherit"
              />
            </span>
            <div className="col-span-full pb-2 md:col-span-1 md:col-start-2 md:row-start-1 md:pr-6 md:pb-0 lg:col-start-3">
              <WeightFader
                label={t("rows.weight")}
                weight={weight}
                before={before.weight}
                step={50}
                onValueChange={(next, { source }) => hero.changeWeight(next, source)}
              />
            </div>
          </Row>

          <Row name="SegmentedControl" slug="segmented-control" label={t("rows.theme")}>
            <span className={cn(VALUE, before.theme !== undefined && BY_AI)}>
              <SegmentedControl<HeroTheme>
                aria-label={t("rows.theme")}
                value={theme}
                onValueChange={(next, { source }) => hero.changeTheme(next, source)}
                showIndicator={false}
                sound
                className={cn("border-0 bg-transparent p-0", REVEAL)}
              >
                <SegmentedControlIndicator className="border-transparent bg-surface-2 shadow-none" />
                {(["light", "dark"] as const).map((choice) => (
                  <SegmentedControlItem
                    key={choice}
                    value={choice}
                    className={cn(
                      "h-11 px-4 text-[length:inherit]",
                      before.theme !== undefined && "data-[checked]:text-(color:--ai-ink)",
                    )}
                  >
                    {t(`rows.${choice}`)}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </span>
          </Row>

          <Row name="Select" slug="select" label={t("rows.font")} className="max-md:hidden">
            <span className={cn(VALUE, before.font !== undefined && BY_AI)}>
              <OldValue onPutBack={() => hero.changeFont(before.font ?? font)}>
                {before.font === undefined ? undefined : t(`rows.${before.font}`)}
              </OldValue>
              <Select<HeroFont>
                items={FONTS.map((value) => ({ value, label: t(`rows.${value}`) }))}
                value={font}
                onValueChange={(next, { source }) => hero.changeFont(next, source)}
                sound
              >
                <SelectTrigger
                  aria-label={t("rows.font")}
                  className="h-11 w-auto min-w-0 rounded-md border-0 bg-transparent p-0 text-[length:inherit] text-inherit shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                />
                <SelectContent align="end" className="min-w-48" />
              </Select>
            </span>
          </Row>

          <Row name="Switch" slug="switch" label={t("rows.sound")}>
            <span className={cn(VALUE, before.sound !== undefined && BY_AI)}>
              <Switch
                key={soundKnown ? "live" : "server"}
                data-ready={soundKnown ? "" : undefined}
                aria-label={t("rows.sound")}
                checked={sound}
                onCheckedChange={(next, { source }) => hero.changeSound(next, source)}
                sound
                className="fader-sound origin-right scale-125 border-transparent shadow-none"
              />
            </span>
          </Row>

          <Row name="Button" slug="button" label={t("rows.github")}>
            <span className={VALUE}>
              <span
                className={cn(
                  "rounded-full transition-shadow duration-200",
                  hero.asking && "shadow-[0_0_0_3px_var(--background),0_0_0_5.5px_var(--ai)]",
                )}
              >
                <Button
                  size="lg"
                  sound
                  data-agent-confirm={t("bar.question")}
                  render={<a href={REPOSITORY} target="_blank" rel="noreferrer noopener" />}
                  // The question is taller than the bar on a small screen.
                  className={cn("px-6 text-base", REVEAL, "max-lg:scroll-mb-40")}
                >
                  <Star aria-hidden="true" className="size-4.5" />
                  {t("rows.star")}
                </Button>
              </span>
            </span>
          </Row>
        </ul>

        <div className="fader-ask-dock">
          <HeroBar hero={hero} />
        </div>
      </div>

      <AgentCursor
        agent={hero.agent}
        steps={heroAllow}
        hideAfter={1500}
        // The bar already reads every step out.
        aria-hidden="true"
        // Its tag names who is at work, and the lower demo on this page has a bridge of its own.
        describe={(change) => (panel.current?.contains(elementOf(change.ref) ?? null) ? "AI" : null)}
        labels={{ change: "AI", step: "AI", press: "AI", pressed: "AI" }}
        className="fader-hero-cursor"
      />
    </section>
  );
}
