"use client";

import { Bell, ChevronDown, PanelTopOpen, RefreshCw } from "lucide-react";
import { AnimatePresence, motion, type Transition, useReducedMotion, type Variants } from "motion/react";
import { useId, useState } from "react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { DocPage, DocRow, DocRows, DocTable } from "@/components/app/docs/doc-page";
import type { MotionRecipe } from "@/components/app/docs/motion-recipes";
import { EASE_IN_OUT, EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import type { HighlightedCode } from "@/lib/highlight";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { CHIP, KEY } from "@/lib/material";
import { cn } from "@/lib/utils";

const CONTINUITY_SPRING: Transition = {
  type: "spring",
  stiffness: 220,
  damping: 17,
  mass: 0.85,
};

const CONTINUITY_LABEL: Variants = {
  hidden: { opacity: 0, filter: "blur(4px)" },
  visible: { opacity: 1, filter: "blur(0px)" },
  exit: { opacity: 0, filter: "blur(4px)" },
};

const DECISIONS = ["frequency", "purpose", "physics", "fallback"] as const;
const TIMINGS = ["press", "tooltip", "dropdown", "modal", "marketing"] as const;
const SECTIONS = ["decisionFramework", "motionTokens", "timing", "recipes", "accessibility"] as const;
const IDS = { decisionFramework: "decision-framework", motionTokens: "motion-tokens", timing: "timing", recipes: "recipes", accessibility: "accessibility" };

export type MotionCode = {
  recipes: { recipe: MotionRecipe; code: HighlightedCode }[];
  reducedMotion: HighlightedCode;
};

/** The motion guide: when to move, with what, for how long, and what stays without it. */
export function MotionPatterns({ path, code }: { path: string; code: MotionCode }) {
  const t = useTranslations("Pages.motionPatterns");
  const bodies = {
    decisionFramework: (
      <DocRows>
        {DECISIONS.map((key) => (
          <DocRow key={key} name={<h3>{t(`decisions.${key}.title`)}</h3>}>
            <p>{t(`decisions.${key}.body`)}</p>
            <p className="mt-1 text-foreground">{t(`decisions.${key}.note`)}</p>
          </DocRow>
        ))}
      </DocRows>
    ),
    motionTokens: <Curves />,
    timing: (
      <>
        <DocTable
          columns={[t("timing.interaction"), t("timing.range"), t("timing.desiredFeel")]}
          rows={TIMINGS.map((key) => [
            t(`timing.rows.${key}.use`),
            <span key={key} className="font-mono text-[14px] whitespace-nowrap text-foreground tabular-nums">
              {t(`timing.rows.${key}.range`)}
            </span>,
            t(`timing.rows.${key}.feel`),
          ])}
        />
        <p>{t("timing.note")}</p>
      </>
    ),
    recipes: (
      <div className="divide-y divide-border border-y border-border">
        {code.recipes.map(({ recipe, code: block }) => (
          <Recipe key={recipe} recipe={recipe} code={block} />
        ))}
      </div>
    ),
    accessibility: (
      <>
        <p>{t("accessibility.body")}</p>
        <CodeBlock {...code.reducedMotion} />
      </>
    ),
  };

  return (
    <DocPage
      title={t("header.title")}
      line={t("header.intro")}
      path={path}
      parts={SECTIONS.map((key) => ({
        id: IDS[key],
        title: t(`sections.${key}.title`),
        name: t(`sections.${key}.name`),
        body: (
          <>
            <p>{t(`sections.${key}.description`)}</p>
            {bodies[key]}
          </>
        ),
      }))}
    />
  );
}

/** The two curves beside each other, moving at the same time, and the two springs. */
function Curves() {
  const t = useTranslations("Pages.motionPatterns.easing");
  const [replay, setReplay] = useState(0);

  return (
    <div>
      <div className="flex items-center justify-between gap-4 pb-4 text-[15px] text-muted-foreground">
        <p>{t("subtitle")}</p>
        <ReplayButton onClick={() => setReplay((current) => current + 1)} />
      </div>
      <div className="grid border-t border-border max-md:divide-y max-md:divide-border md:grid-cols-2 md:divide-x md:divide-border">
        <Curve key={`out-${replay}`} name="EASE_OUT" ease={EASE_OUT} text={t("easeOut")} />
        <Curve key={`in-out-${replay}`} name="EASE_IN_OUT" ease={EASE_IN_OUT} text={t("easeInOut")} />
      </div>
      <DocRows>
        <DocRow name={<code className="font-mono text-[14px]">SPRING_PRESS</code>}>{t("springPress")}</DocRow>
        <DocRow name={<code className="font-mono text-[14px]">SPRING_LAYOUT</code>}>{t("springLayout")}</DocRow>
      </DocRows>
    </div>
  );
}

function Curve({ name, ease, text }: { name: string; ease: readonly [number, number, number, number]; text: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="py-6 md:first:pr-8 md:last:pl-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-mono">
        <span className="text-[14px] font-medium">{name}</span>
        <span className="text-[13px] text-ink-3">[{ease.join(", ")}]</span>
      </div>
      <div className="mt-7 h-3 w-48 max-w-full rounded-full bg-surface-2 p-0.5">
        <motion.div
          initial={{ opacity: 0.5, transform: "translateX(0px)" }}
          animate={{ opacity: 1, transform: reduce ? "translateX(0px)" : "translateX(180px)" }}
          transition={{ duration: reduce ? 0.18 : 0.9, ease }}
          className="size-2 rounded-full bg-foreground"
        />
      </div>
      <p className="mt-6 text-[15px] leading-normal text-muted-foreground">{text}</p>
    </div>
  );
}

function Recipe({ recipe, code }: { recipe: MotionRecipe; code: HighlightedCode }) {
  const t = useTranslations("Pages.motionPatterns.recipes");
  return (
    <article className="py-8">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="text-[15px] leading-normal text-muted-foreground">
          <h3 className="text-[19px] font-medium tracking-[-0.012em] text-foreground">{t(`${recipe}.title`)}</h3>
          <p className="mt-2">{t(`${recipe}.description`)}</p>
          <dl className="mt-5 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-y-2">
            {(["purpose", "avoid"] as const).map((rule) => (
              <div key={rule} className="contents">
                <dt className="font-medium text-foreground">{t(rule)}</dt>
                <dd>{t(`${recipe}.${rule}`)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex min-h-52 items-center justify-center rounded-[20px] bg-card p-6">
          <RecipeDemo recipe={recipe} />
        </div>
      </div>
      <details className="group/code mt-5">
        <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-sm text-[14px] font-medium text-ink-3 transition-colors group-open/code:text-foreground hover:text-foreground pointer-coarse:h-10 [&::-webkit-details-marker]:hidden">
          {t("viewRecipe")}
          <ChevronDown aria-hidden="true" className="size-4 group-open/code:rotate-180" />
        </summary>
        <CodeBlock {...code} className="mt-3" />
      </details>
    </article>
  );
}

function RecipeDemo({ recipe }: { recipe: MotionRecipe }) {
  const t = useTranslations("Pages.motionPatterns.demos");
  const reduce = useReducedMotion();
  const hoverCapable = useHoverCapable();
  const [replay, setReplay] = useState(0);
  const [iconActive, setIconActive] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<"Preview" | "Code">("Preview");
  const tabsId = useId();

  if (recipe === "press") {
    return (
      <motion.button
        type="button"
        whileTap={reduce ? undefined : { scale: 0.97 }}
        transition={SPRING_PRESS}
        className={cn(
          "h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          KEY,
        )}
      >
        {t("pressMe")}
      </motion.button>
    );
  }

  if (recipe === "icon") {
    const active = iconActive && hoverCapable && !reduce;

    return (
      <button
        type="button"
        onMouseEnter={() => setIconActive(true)}
        onMouseLeave={() => setIconActive(false)}
        onFocus={() => setIconActive(true)}
        onBlur={() => setIconActive(false)}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          CHIP,
        )}
      >
        <motion.span
          animate={active ? { rotate: [0, 12, -8, 4, 0] } : { rotate: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
          style={{ transformOrigin: "top center" }}
        >
          <Bell className="size-4" aria-hidden="true" />
        </motion.span>
        {t("hoverBell")}
      </button>
    );
  }

  if (recipe === "reveal") {
    return (
      <div className="flex w-full flex-col items-center">
        <ReplayButton onClick={() => setReplay((current) => current + 1)} />
        <motion.div
          key={replay}
          initial={{
            opacity: 0,
            transform: reduce ? "none" : "translateY(8px)",
            filter: reduce ? "none" : "blur(4px)",
          }}
          animate={{
            opacity: 1,
            transform: "translateY(0px)",
            filter: "blur(0px)",
          }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
          className="mt-3 w-48 rounded-xl border border-border bg-card p-3"
        >
          <p className="text-sm font-medium text-foreground">{t("newSurface")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("readyBeforeFocus")}
          </p>
        </motion.div>
      </div>
    );
  }

  if (recipe === "layout") {
    const transition = reduce ? { duration: 0 } : CONTINUITY_SPRING;

    return (
      <motion.div
        layout
        transition={transition}
        className="inline-flex"
      >
        <motion.button
          layout
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? t("collapsePanel") : t("expandPanel")}
          onClick={() => setExpanded((current) => !current)}
          whileTap={reduce ? undefined : { scale: 0.97 }}
          transition={transition}
          style={{ borderRadius: 9999 }}
          className={cn(
            "relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full p-1 pr-1 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            CHIP,
          )}
        >
          <motion.span
            layout="position"
            transition={transition}
            className="inline-grid size-9 shrink-0 place-items-center rounded-full bg-background"
          >
            <PanelTopOpen className="size-4" aria-hidden="true" />
          </motion.span>
          <AnimatePresence mode="popLayout" initial={false}>
            {expanded ? (
              <motion.span
                key="continuity-label"
                layout
                variants={CONTINUITY_LABEL}
                initial={reduce ? { opacity: 0 } : "hidden"}
                animate={reduce ? { opacity: 1 } : "visible"}
                exit={reduce ? { opacity: 0 } : "exit"}
                transition={transition}
                className="relative inline-flex w-max items-center whitespace-nowrap pr-4"
              >
                {t("openPanel")}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </motion.button>
      </motion.div>
    );
  }

  return (
    <div className="w-full max-w-64 rounded-2xl bg-card p-2">
      <div role="tablist" aria-label={t("exampleViews")} className="grid grid-cols-2 gap-1">
        {(["Preview", "Code"] as const).map((item) => {
          const selected = tab === item;
          return (
            <button
              key={item}
              id={`${tabsId}-${item}-tab`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${tabsId}-panel`}
              onClick={() => setTab(item)}
              className={cn(
                "relative h-9 rounded-full px-4 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                // On touch screens the hit area stays the 40 px it was before the tab moved to the 36 px scale.
                "any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-x-0 any-pointer-coarse:before:-inset-y-0.5",
                selected
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item === "Preview" ? t("preview") : t("code")}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          id={`${tabsId}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-${tab}-tab`}
          initial={{
            opacity: 0,
            transform: reduce ? "none" : "translateY(4px)",
          }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          exit={{
            opacity: 0,
            transform: reduce ? "none" : "translateY(-4px)",
            transition: { duration: 0.12, ease: EASE_OUT },
          }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="mt-2 rounded-lg bg-background p-4 text-sm text-foreground"
        >
          {tab === "Preview" ? t("livePreview") : t("copyReadySource")}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ReplayButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations("Pages.motionPatterns.demos");
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={useReducedMotion() ? undefined : { scale: 0.97 }}
      transition={SPRING_PRESS}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground pointer-coarse:h-10"
    >
      <RefreshCw className="size-3.5" aria-hidden="true" />
      {t("replay")}
    </motion.button>
  );
}
