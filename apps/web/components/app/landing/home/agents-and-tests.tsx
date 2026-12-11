"use client";

import { type AgentComponent, createAgent } from "@ui-sdk/react/agent";
import { Check, Sparkles } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { registry } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { SECTION_GAP, WRAP } from "./section-heading";

/** Interactive controls verified in `agent-coverage.test.tsx` (all categories except synthesized sounds). */
const INTERACTIVE_COUNT = registry
  .filter((category) => category.slug !== "sounds")
  .reduce((total, category) => total + category.components.length, 0);

type Agent = ReturnType<typeof createAgent>;
let bridge: Agent | null = null;
/** One bridge for the page, made in the browser the first time the panel mounts. */
function getAgent() {
  bridge ??= createAgent();
  return bridge;
}

const SWITCHES = ["emailAlerts", "weeklySummary"] as const;
type SwitchKey = (typeof SWITCHES)[number];
type PromptId = "alertsLoud" | "muteAll" | "reset";

type AgentStepSpec = {
  ref: string;
  action: "setChecked" | "setValue";
  args: [boolean] | [number];
};

const PANEL = "min-w-0";
const H3 =
  "font-display text-[1.625rem] leading-[1.1] tracking-[-0.01em] [font-variation-settings:'wdth'_100,'wght'_700]";

/** What the bridge reports for this panel's controls: the real snapshot, scoped to them. */
function useSnapshot(labels: string[]) {
  const [entries, setEntries] = useState<AgentComponent[] | null>(null);
  const key = labels.join("|");
  useEffect(() => {
    const agent = getAgent();
    const wanted = key.split("|");
    let frame = 0;
    const read = () => {
      const seen = new Set<string>();
      const matched = agent.snapshot().filter((entry) => {
        const label = entry.label ?? "";
        if (!wanted.includes(label) || seen.has(label)) return false;
        seen.add(label);
        return true;
      });
      setEntries(matched);
    };
    const scheduleRead = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    scheduleRead();
    const stop = agent.subscribe(() => {
      read();
      scheduleRead();
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [key]);
  return entries;
}

function formatCall(step: AgentStepSpec) {
  return `${step.action}(${JSON.stringify(step.ref)}, ${JSON.stringify(step.args[0])})`;
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function AgentPanel() {
  const t = useTranslations("Landing.agents");
  const reduced = useReducedMotion();
  const [checked, setChecked] = useState<Record<SwitchKey, boolean>>({
    emailAlerts: false,
    weeklySummary: true,
  });
  const [volume, setVolume] = useState(40);
  const [running, setRunning] = useState(false);
  const [activeRef, setActiveRef] = useState<string | null>(null);
  const [trace, setTrace] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const emailLabel = t("switches.emailAlerts");
  const weeklyLabel = t("switches.weeklySummary");
  const volumeLabel = t("volume");
  const labels = [emailLabel, weeklyLabel, volumeLabel];
  const entries = useSnapshot(labels);

  const prompts: { id: PromptId; steps: AgentStepSpec[] }[] = [
    {
      id: "alertsLoud",
      steps: [
        { ref: emailLabel, action: "setChecked", args: [true] },
        { ref: volumeLabel, action: "setValue", args: [80] },
      ],
    },
    {
      id: "muteAll",
      steps: [
        { ref: emailLabel, action: "setChecked", args: [false] },
        { ref: weeklyLabel, action: "setChecked", args: [false] },
      ],
    },
    {
      id: "reset",
      steps: [
        { ref: emailLabel, action: "setChecked", args: [false] },
        { ref: weeklyLabel, action: "setChecked", args: [true] },
        { ref: volumeLabel, action: "setValue", args: [40] },
      ],
    },
  ];

  const runPrompt = async (steps: AgentStepSpec[]) => {
    const id = ++runIdRef.current;
    setRunning(true);
    setTrace([]);
    const completed: string[] = [];

    for (const step of steps) {
      if (runIdRef.current !== id) return;
      const call = formatCall(step);
      setActiveRef(step.ref);
      setStatus(t("logRunning", { step: call }));
      const result = await getAgent().act({
        steps: [{ ref: step.ref, action: step.action, args: step.args }],
      });
      if (runIdRef.current !== id) return;
      if (!result.ok) {
        setStatus(result.error?.message ?? t("logFail"));
        setActiveRef(null);
        setRunning(false);
        return;
      }
      completed.push(call);
      setTrace([...completed]);
      if (!reduced && steps.length > 1) {
        await wait(260);
      }
    }

    if (runIdRef.current !== id) return;
    setActiveRef(null);
    setRunning(false);
    setStatus(t("logDone", { count: steps.length }));
  };

  return (
    <div className={PANEL}>
      <h3 id="agents-heading" className={H3}>
        {t("title")}
      </h3>
      <p className="mt-2.5 max-w-[38em] text-muted-foreground">{t("body")}</p>

      <div className="mt-6 grid items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="border-b border-border px-4 py-2.5 text-[12px] font-medium text-ink-3">
              {t("userPanel")}
            </div>
            <div className="grid gap-4 p-4 sm:p-[18px]">
              {SWITCHES.map((key) => {
                const label = t(`switches.${key}`);
                return (
                  <div key={key} className="flex items-center justify-between gap-4">
                    <Label
                      htmlFor={`agent-demo-${key}`}
                      className="text-[14.5px] font-normal text-foreground"
                    >
                      {label}
                    </Label>
                    <Switch
                      id={`agent-demo-${key}`}
                      aria-label={label}
                      checked={checked[key]}
                      onCheckedChange={(value) =>
                        setChecked((current) => ({ ...current, [key]: value }))
                      }
                    />
                  </div>
                );
              })}

              <Field className="border-t border-border/70 pt-3.5">
                <Slider
                  value={volume}
                  min={0}
                  max={100}
                  step={5}
                  format={(v) => `${v}%`}
                  onValueChange={(next) => setVolume(next as number)}
                >
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <FieldLabel className="text-[14px] font-normal text-foreground">
                      {volumeLabel}
                    </FieldLabel>
                    <SliderValue className="text-xs font-medium tabular-nums text-muted-foreground" />
                  </div>
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </Field>
            </div>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3">
            <Sparkles aria-hidden="true" className="size-3.5 text-accent" />
            {t("promptsLabel")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {prompts.map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                disabled={running}
                onClick={() => runPrompt(prompt.steps)}
                className="inline-flex h-8.5 cursor-pointer items-center rounded-lg border border-border-strong bg-surface-2 px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
              >
                “{t(`prompts.${prompt.id}`)}”
              </button>
            ))}
          </div>

          <div
            aria-live="polite"
            className={cn(
              "mt-3.5 rounded-xl border border-dashed border-border-strong px-3.5 py-3 text-[13px] text-muted-foreground",
              status && "border-solid bg-card/70",
            )}
          >
            <p className={cn(status && "text-foreground")}>{status ?? t("logIdle")}</p>
            {trace.length ? (
              <ul className="mt-2 space-y-1 font-mono text-[11.5px] text-muted-foreground">
                {trace.map((line) => (
                  <li key={line} className="flex items-center gap-1.5">
                    <Check aria-hidden="true" className="size-3 shrink-0 text-success" />
                    <span className="truncate">{line}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <figure className="m-0 flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
          <figcaption className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5 text-[12px]">
            <span className="whitespace-nowrap font-medium text-ink-3">{t("snapshot")}</span>
            <span className="truncate font-mono text-[11px] text-muted-foreground">{t("snapshotNote")}</span>
          </figcaption>
          <ul className="divide-y divide-border/70">
            {(entries ?? []).map((entry) => {
              const label = entry.label ?? entry.component;
              const isHighlighted = activeRef === label;
              const stateText =
                typeof entry.checked === "boolean"
                  ? entry.checked
                    ? t("stateOn")
                    : t("stateOff")
                  : typeof entry.value === "number"
                    ? `${entry.value}%`
                    : String(entry.value ?? "");
              const actions = Array.isArray(entry.actions) ? (entry.actions as string[]) : [];
              return (
                <li
                  key={entry.ref ?? label}
                  className={cn(
                    "px-4 py-3 transition-colors",
                    isHighlighted && "bg-accent/10",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {entry.component}
                      </span>
                      <span className="truncate text-[13.5px] font-medium text-foreground">
                        {label}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
                      {stateText}
                    </span>
                  </div>
                  {actions.length ? (
                    <p className="mt-1.5 font-mono text-[11px] text-ink-3">
                      {t("actionsLabel")}: {actions.join(", ")}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </figure>
      </div>
    </div>
  );
}

const TESTS = ["agentCoverage", "keyboard", "axe", "reducedMotion", "browser"] as const;

function TestsPanel() {
  const t = useTranslations("Landing.tests");
  return (
    <div className={PANEL}>
      <h3 className={H3}>{t("title")}</h3>
      <p className="mt-2.5 max-w-[36em] text-muted-foreground">{t("body")}</p>
      <ul className="mt-6 grid gap-2.5">
        {TESTS.map((key) => (
          <li
            key={key}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-3 rounded-[13px] border border-border bg-card px-3.5 py-3 text-[14.5px]"
          >
            <span className="mt-0.5 grid size-6 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--success)_16%,transparent)] text-success">
              <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-foreground">{t(`items.${key}.name`)}</p>
                {key === "agentCoverage" ? (
                  <code className="rounded-[7px] border border-border bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    agent-coverage.test.tsx
                  </code>
                ) : null}
              </div>
              <p className="text-[13px] text-ink-3">
                {key === "agentCoverage"
                  ? t("items.agentCoverage.detail", { count: INTERACTIVE_COUNT })
                  : t(`items.${key}.detail`)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What an agent sees of real components on this page, beside what the library is tested for. */
export function AgentsAndTests() {
  return (
    <section aria-labelledby="agents-heading" className={cn(WRAP, SECTION_GAP)}>
      <div className="grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <AgentPanel />
        <TestsPanel />
      </div>
    </section>
  );
}
