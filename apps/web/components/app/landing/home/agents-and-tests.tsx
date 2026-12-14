"use client";

import { type AgentComponent, createAgent } from "@ui-sdk/react/agent";
import { ArrowUpRight, Check, Play } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { Button } from "@/components/ui/button";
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
import { Link } from "@/lib/navigation";
import { registry } from "@/lib/registry";
import { MCP_ENDPOINT, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";

/** Prompt copied by "Agent prompt" — gives coding agents the skill, registry, and MCP in one paste. */
const AGENT_PROMPT = `Read ${SITE_URL}/skill.md (or run \`npx skills add afif1400/faderui --skill faderui\`) to find and install Fader UI components, micro-interactions, and sounds via \`npx shadcn@latest add ${SITE_URL}/r/<slug>.json\` or the MCP server at ${MCP_ENDPOINT}.`;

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

const SPEC_KEYS = ["agentCoverage", "axe", "keyboard", "browser"] as const;

/** What the bridge reports for this panel's controls: the real snapshot, scoped to them. */
function useSnapshot(labels: string[]) {
  const [entries, setEntries] = useState<AgentComponent[] | null>(null);
  const lastSigRef = useRef("");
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
      const sig = matched
        .map((e) => `${e.ref ?? e.label}:${String(e.checked)}:${String(e.value)}`)
        .join("|");
      if (sig === lastSigRef.current) return;
      lastSigRef.current = sig;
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

function AgentBridgeConsole() {
  const t = useTranslations("Landing.agents");
  const heroT = useTranslations("Landing.hero");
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
    if (running) return;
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
    <div>
      <SectionHeading
        id="agents-heading"
        eyebrow={t("eyebrow")}
        title={t("title")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/docs/ai-agents#mcp-server"
              className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>{t("mcpLink")}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <a
              href="/skill.md"
              className="inline-flex h-9 items-center rounded-full border border-border px-4 font-mono text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              /skill.md
            </a>
            <CopyButton
              text={AGENT_PROMPT}
              label={heroT("copyPrompt")}
              className="h-9 rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground shadow-none hover:border-border-strong hover:bg-surface-2"
            />
          </div>
        }
      >
        {t("body")}
      </SectionHeading>

      <div className="relative">
        <div
          aria-hidden="true"
          className="fader-agent-glow pointer-events-none absolute -inset-x-6 -top-10 h-56 rounded-full"
        />

        <div className="fader-chassis relative overflow-hidden rounded-[22px] sm:rounded-[26px]">
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-2 lg:gap-5">
            {/* Left bay: real interactive controls */}
            <div className="fader-well flex min-w-0 flex-col rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-border/75 bg-[var(--home-chassis-bar)] px-4 py-3 text-xs sm:px-5">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.06em] text-foreground uppercase">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                  {t("userPanel")}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  Switch · Slider
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-center gap-3.5 p-4 sm:p-5">
                {SWITCHES.map((key) => {
                  const label = t(`switches.${key}`);
                  const targeted = activeRef === label;
                  return (
                    <div
                      key={key}
                      className={cn(
                        "flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5 transition-colors duration-150",
                        targeted
                          ? "border-success/60 bg-success/10"
                          : "border-border/80 bg-card/65",
                      )}
                    >
                      <Label
                        htmlFor={`agent-demo-${key}`}
                        className="text-[14.5px] font-medium text-foreground"
                      >
                        {label}
                      </Label>
                      <Switch
                        id={`agent-demo-${key}`}
                        aria-label={label}
                        sound
                        checked={checked[key]}
                        onCheckedChange={(value) =>
                          setChecked((current) => ({ ...current, [key]: value }))
                        }
                      />
                    </div>
                  );
                })}

                <Field
                  className={cn(
                    "rounded-xl border px-4 py-3.5 transition-colors duration-150",
                    activeRef === volumeLabel
                      ? "border-success/60 bg-success/10"
                      : "border-border/80 bg-card/65",
                  )}
                >
                  <Slider
                    value={volume}
                    min={0}
                    max={100}
                    step={5}
                    sound
                    format={(v) => `${v}%`}
                    onValueChange={(next) => setVolume(next as number)}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-4">
                      <FieldLabel className="text-[14px] font-medium text-foreground">
                        {volumeLabel}
                      </FieldLabel>
                      <SliderValue className="font-mono text-xs font-medium text-foreground tabular-nums" />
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

            {/* Right bay: live UI SDK snapshot */}
            <figure className="fader-well m-0 flex min-w-0 flex-col overflow-hidden rounded-2xl">
              <figcaption className="flex items-center justify-between gap-2 border-b border-border/75 bg-[var(--home-chassis-bar)] px-4 py-3 text-xs sm:px-5">
                <span className="truncate font-mono text-[11.5px] font-medium text-foreground">
                  {t("snapshot")}
                </span>
                <span className="hidden shrink-0 font-mono text-[11px] text-muted-foreground sm:inline">
                  {t("snapshotNote")}
                </span>
              </figcaption>

              <ul className="flex-1 divide-y divide-border/75 p-2 sm:p-3">
                {(entries ?? []).map((entry) => {
                  const label = entry.label ?? entry.component;
                  const isHighlighted = activeRef === label;
                  const isTruthy =
                    typeof entry.checked === "boolean"
                      ? entry.checked
                      : typeof entry.value === "number"
                        ? entry.value > 0
                        : false;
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
                        "rounded-xl px-3.5 py-3.5 transition-colors duration-150",
                        isHighlighted && "bg-success/10",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="rounded-md border border-border bg-surface-2/85 px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                            {entry.component}
                          </span>
                          <span className="truncate text-[14px] font-medium text-foreground">
                            {label}
                          </span>
                        </div>

                        <span
                          className={cn(
                            "inline-flex h-6 shrink-0 items-center rounded-full border px-2.5 font-mono text-[11.5px] tabular-nums transition-colors",
                            isTruthy
                              ? "border-success/35 bg-success/12 font-medium text-success"
                              : "border-border bg-card text-muted-foreground",
                          )}
                        >
                          {stateText}
                        </span>
                      </div>

                      {actions.length ? (
                        <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                          <span className="text-ink-3">{t("actionsLabel")}:</span>{" "}
                          {actions.join(", ")}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </figure>
          </div>

          {/* Integrated live prompt execution bar */}
          <div className="border-t border-border/80 bg-[var(--home-chassis-bar)] px-4 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 font-mono text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                  {t("promptsLabel")}
                </span>
                {prompts.map((prompt) => (
                  <Button
                    key={prompt.id}
                    variant="outline"
                    size="sm"
                    sound
                    aria-disabled={running}
                    onClick={() => {
                      void runPrompt(prompt.steps);
                    }}
                    className="gap-1.5 bg-background/90 text-[12.5px] aria-disabled:cursor-wait aria-disabled:opacity-60"
                  >
                    <Play aria-hidden="true" className="size-2.5 fill-current text-success" />
                    <span>“{t(`prompts.${prompt.id}`)}”</span>
                  </Button>
                ))}
              </div>

              <div aria-live="polite" className="min-w-0 text-xs text-muted-foreground">
                <p className={cn("font-mono text-pretty", status && "text-foreground")}>
                  {status ?? t("logIdle")}
                </p>
              </div>
            </div>

            {trace.length ? (
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border/75 pt-3 font-mono text-[11.5px] text-muted-foreground">
                {trace.map((line) => (
                  <li key={line} className="flex items-center gap-1.5">
                    <Check aria-hidden="true" className="size-3.5 shrink-0 text-success" />
                    <span className="text-foreground">{line}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function VerificationLedger() {
  const t = useTranslations("Landing.tests");
  return (
    <dl className="mt-10 grid grid-cols-2 border-y border-border/80 lg:grid-cols-4 lg:divide-x lg:divide-border/80">
      {SPEC_KEYS.map((key, index) => (
        <div
          key={key}
          className={cn(
            "min-w-0 py-7 lg:px-7 lg:first:pl-0 lg:last:pr-0",
            index < 2 && "border-b border-border/80 lg:border-b-0",
            index % 2 === 0 && "pr-5 lg:pr-7",
            index % 2 === 1 && "border-l border-border/80 pl-5 lg:border-l lg:pl-7",
          )}
        >
          <dt className="fader-display-ink font-sans text-[clamp(1.7rem,2.7vw,2.3rem)] leading-none font-semibold tracking-[-0.04em] tabular-nums">
            {key === "agentCoverage"
              ? t("agentCoverage.metric", { count: INTERACTIVE_COUNT })
              : t(`${key}.metric`)}
          </dt>
          <dd className="mt-2.5 text-[13.5px] leading-snug text-muted-foreground">
            {t(`${key}.label`)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Section 3: live UI SDK agent operability console followed by a 4-column verification ledger. */
export function AgentsAndTests() {
  return (
    <section
      aria-labelledby="agents-heading"
      className={cn(WRAP, SECTION_GAP, "scroll-mt-20")}
    >
      <AgentBridgeConsole />
      <VerificationLedger />
    </section>
  );
}
