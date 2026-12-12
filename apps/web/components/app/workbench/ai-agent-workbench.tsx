"use client";

import { type AgentComponent, createAgent } from "@ui-sdk/react/agent";
import {
  ArrowUpRight,
  Check,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { CopyButton } from "@/components/app/docs/copy-button";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { StatusDot, type StatusDotState } from "@/components/micro/status-dot";
import {
  AiPromptInput,
  type PromptAttachment,
} from "@/components/ui/ai-prompt-input";
import {
  ArtifactSplitView,
  type ArtifactVersion,
  type ArtifactViewMode,
} from "@/components/ui/artifact-split-view";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  type ReasoningStatus,
  type ReasoningStep,
  ReasoningTrace,
} from "@/components/ui/reasoning-trace";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";
import { StreamingText } from "@/components/ui/streaming-text";
import { Switch } from "@/components/ui/switch";
import {
  ToolCallCard,
  ToolCallGroup,
  type ToolCallStatus,
} from "@/components/ui/tool-call-card";
import { EASE_OUT } from "@/lib/ease";
import { getMotionSpeed } from "@/lib/motion-speed";
import { Link } from "@/lib/navigation";
import { SITE_URL } from "@/lib/site";
import {
  clickSound,
  detentSound,
  popInSound,
  successChimeSound,
  tickSound,
  toggleOnSound,
} from "@/lib/sounds";
import { cn } from "@/lib/utils";

type Agent = ReturnType<typeof createAgent>;
let workbenchBridge: Agent | null = null;

function getWorkbenchAgent() {
  workbenchBridge ??= createAgent();
  return workbenchBridge;
}

type ScenarioId = "canary" | "rollback" | "custom";

type ToolRunRow = {
  id: string;
  toolName: string;
  summary: string;
  status: ToolCallStatus;
  durationMs?: number;
  args: Record<string, unknown>;
  result?: Record<string, unknown>;
};

const WORKBENCH_ATTACHMENTS: PromptAttachment[] = [
  { id: "release-card", name: "release-card.tsx", meta: "1.4 KB", kind: "code" },
  { id: "snapshot", name: "ui-sdk.snapshot.json", meta: "2 controls", kind: "file" },
];

const WORKBENCH_COMPONENTS = [
  { slug: "ai-prompt-input", label: "AiPromptInput" },
  { slug: "reasoning-trace", label: "ReasoningTrace" },
  { slug: "tool-call-card", label: "ToolCallCard" },
  { slug: "streaming-text", label: "StreamingText" },
  { slug: "artifact-split-view", label: "ArtifactSplitView" },
] as const;

const INSTALL_ALL_AI_CMD = `npx shadcn@latest add ${WORKBENCH_COMPONENTS.map((c) => `${SITE_URL}/r/${c.slug}.json`).join(" ")}`;

const RELEASE_CARD_V1_CODE = `import { Switch } from "./switch";
import { Slider } from "./slider";
import { RollingCounter } from "./counter";

export function ReleaseCard(props) {
  return (
    <div className="rounded-xl border p-4">
      <RollingCounter value={props.traffic} />
      <Switch
        aria-label="Canary rollout"
        checked={props.canary}
        sound
      />
      <Slider value={props.traffic} sound />
    </div>
  );
}`;

const RELEASE_CARD_V2_CODE = `import { Switch } from "./switch";
import { Slider } from "./slider";
import { RollingCounter } from "./counter";
import { HoldToConfirm } from "./hold";

// Driven by people & createAgent().act()
export function ReleaseCard(props) {
  return (
    <div className="rounded-xl border p-4">
      <RollingCounter value={props.traffic} />
      <Switch aria-label="Canary rollout"
        checked={props.canary} sound />
      <Slider value={props.traffic} sound />
      <HoldToConfirm variant="outline" sound>
        Hold to promote
      </HoldToConfirm>
    </div>
  );
}`;

function scaledDelay(ms: number, reduced: boolean | null) {
  if (reduced) return Math.min(ms, 80);
  const speed = Math.max(0.15, getMotionSpeed());
  return Math.max(40, Math.round(ms / speed));
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function parseCustomPrompt(raw: string): {
  canary: boolean;
  traffic: number;
  version: "v1" | "v2";
} {
  const lower = raw.toLowerCase();
  const isRollback =
    lower.includes("rollback") ||
    lower.includes("disable") ||
    lower.includes("off") ||
    lower.includes("stop canary");
  const numMatch = raw.match(/(\d{1,3})\s*%?/);
  const parsedNum = numMatch ? Math.min(100, Math.max(0, Number(numMatch[1]))) : null;
  if (isRollback) {
    return {
      canary: false,
      traffic: parsedNum ?? 0,
      version: "v1",
    };
  }
  const snapped = parsedNum !== null ? Math.round(parsedNum / 5) * 5 : 65;
  return {
    canary: snapped > 0,
    traffic: snapped,
    version: "v2",
  };
}

/** Live UI SDK snapshot scoped strictly to the workbench's own controls. */
function useWorkbenchSnapshot(labels: readonly string[], syncKey: string) {
  const [entries, setEntries] = useState<AgentComponent[]>([]);
  const lastSigRef = useRef("");
  const key = labels.join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: syncKey is the trigger - re-read the snapshot when workbench state changes.
  useEffect(() => {
    const agent = getWorkbenchAgent();
    const wanted = key.split("|");
    let frame = 0;
    let frame2 = 0;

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
      cancelAnimationFrame(frame2);
      frame = requestAnimationFrame(() => {
        read();
        frame2 = requestAnimationFrame(read);
      });
    };

    read();
    scheduleRead();
    const stop = agent.subscribe(() => {
      read();
      scheduleRead();
    });

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(frame2);
      stop();
    };
  }, [key, syncKey]);

  return entries;
}

type ReleasePreviewProps = {
  version: "v1" | "v2";
  canary: boolean;
  traffic: number;
  promoted: boolean;
  activeControl: string | null;
  canaryLabel: string;
  trafficLabel: string;
  onCanaryChange: (next: boolean) => void;
  onTrafficChange: (next: number) => void;
  onPromote: () => void;
};

function ReleaseCardPreview({
  version,
  canary,
  traffic,
  promoted,
  activeControl,
  canaryLabel,
  trafficLabel,
  onCanaryChange,
  onTrafficChange,
  onPromote,
}: ReleasePreviewProps) {
  const t = useTranslations("Landing.workbench.preview");
  const reduced = useReducedMotion();

  return (
    <div className="w-full max-w-[310px] rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusDot status={canary ? "online" : "offline"} showLabel={false} />
          <span className="text-xs font-medium text-foreground">{t("title")}</span>
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-medium transition-colors duration-200",
            version === "v2"
              ? "border-fader-accent/50 bg-fader-accent/12 text-foreground"
              : "border-border bg-surface-2 text-muted-foreground",
          )}
        >
          {version}
        </span>
      </div>

      <div className="mt-3.5 flex items-baseline justify-between gap-3 border-b border-border/70 pb-3.5">
        <div>
          <RollingCounter value={traffic} suffix="%" size="lg" />
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">{t("trafficSub")}</p>
        </div>
        <span
          className={cn(
            "rounded-full border px-2 py-0.5 font-mono text-[10.5px] transition-colors",
            canary
              ? "border-success/40 bg-success/10 text-success"
              : "border-border bg-surface-2 text-ink-3",
          )}
        >
          {canary ? t("stateLive") : t("stateStandby")}
        </span>
      </div>

      <div className="mt-3.5 space-y-3.5">
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 -mx-2 transition-colors duration-200",
            activeControl === canaryLabel && "bg-fader-accent/12 ring-1 ring-fader-accent/40",
          )}
        >
          <Label
            htmlFor="wb-canary-rollout"
            className="text-[13px] font-medium text-foreground"
          >
            {canaryLabel}
          </Label>
          <Switch
            id="wb-canary-rollout"
            aria-label={canaryLabel}
            size="sm"
            sound
            checked={canary}
            onCheckedChange={onCanaryChange}
          />
        </div>

        <Field
          className={cn(
            "rounded-lg px-2 py-1.5 -mx-2 transition-colors duration-200",
            activeControl === trafficLabel && "bg-fader-accent/12 ring-1 ring-fader-accent/40",
          )}
        >
          <Slider
            size="sm"
            sound
            value={traffic}
            min={0}
            max={100}
            step={5}
            format={(v) => `${v}%`}
            onValueChange={(next) => onTrafficChange(next as number)}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <FieldLabel className="text-[12.5px] font-normal text-muted-foreground">
                {trafficLabel}
              </FieldLabel>
              <SliderValue className="font-mono text-[11.5px] font-medium text-foreground tabular-nums" />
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

      <AnimatePresence initial={false}>
        {version === "v2" ? (
          <motion.div
            key="v2-footer"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="mt-3.5 border-t border-border/70 pt-3.5"
          >
            {promoted ? (
              <div className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-success/40 bg-success/10 text-xs font-medium text-success">
                <Check aria-hidden="true" className="size-3.5" />
                <span>{t("promoted")}</span>
              </div>
            ) : (
              <HoldToConfirm
                variant="outline"
                sound
                durationMs={900}
                labels={{ confirmed: t("promoted") }}
                onConfirm={onPromote}
                className="w-full"
              >
                {t("holdToPromote")}
              </HoldToConfirm>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export type AiAgentWorkbenchProps = {
  /** Compact framing when embedded inside the homepage LiveWall tab. Default: false */
  embedded?: boolean;
  /** Optional wrapper classes. */
  className?: string;
};

/**
 * Interactive composite showcase uniting Fader UI's five Wave 1 AI components
 * (`AiPromptInput`, `ReasoningTrace`, `ToolCallGroup`/`ToolCallCard`,
 * `StreamingText`, `ArtifactSplitView`) with live `@ui-sdk/react` controls
 * operated directly through `createAgent().act()` and synthesized Web Audio.
 */
export function AiAgentWorkbench({ embedded = false, className }: AiAgentWorkbenchProps) {
  const t = useTranslations("Landing.workbench");
  const reduced = useReducedMotion();
  const { enabled: soundEnabled, setEnabled: setSoundEnabled } = useSiteSound();

  const canaryLabel = t("controls.canaryRollout");
  const trafficLabel = t("controls.rolloutTraffic");
  const snapshotLabels = useMemo(
    () => [canaryLabel, trafficLabel] as const,
    [canaryLabel, trafficLabel],
  );
  // Target live UI SDK controls inside ArtifactSplitView preview (starts synced with v2 trace)
  const [canary, setCanary] = useState(true);
  const [traffic, setTraffic] = useState(65);
  const [promoted, setPromoted] = useState(false);
  const [artifactVersion, setArtifactVersion] = useState<string>("v2");
  const [artifactMode, setArtifactMode] = useState<ArtifactViewMode>("split");
  const [activeControl, setActiveControl] = useState<string | null>(null);

  const snapshotSyncKey = `${String(canary)}:${traffic}:${artifactMode}:${artifactVersion}:${activeControl ?? ""}`;
  const snapshotEntries = useWorkbenchSnapshot(snapshotLabels, snapshotSyncKey);

  // Default to full-width Preview on compact phones so controls never feel cramped.
  useEffect(() => {
    if (window.innerWidth < 640) {
      setArtifactMode("preview");
    }
  }, []);

  // Conversation / run state
  const [phase, setPhase] = useState<"idle" | "thinking" | "acting" | "streaming" | "done">(
    "done",
  );
  const [userPrompt, setUserPrompt] = useState(t("scenarios.canary.prompt"));
  const [draftPrompt, setDraftPrompt] = useState("");
  const [attachments, setAttachments] = useState<PromptAttachment[]>(WORKBENCH_ATTACHMENTS);

  const [reasoningStatus, setReasoningStatus] = useState<ReasoningStatus>("done");
  const [reasoningDurationMs, setReasoningDurationMs] = useState<number>(1400);
  const [reasoningSteps, setReasoningSteps] = useState<ReasoningStep[]>([
    {
      id: "inspect",
      title: t("steps.inspectTitle"),
      detail: t("steps.inspectDetail"),
      status: "done",
      durationMs: 320,
    },
    {
      id: "act",
      title: t("steps.actTitle"),
      detail: t("steps.actDetail", { traffic: 65 }),
      status: "done",
      durationMs: 640,
    },
    {
      id: "artifact",
      title: t("steps.artifactTitle", { version: "v2" }),
      detail: t("steps.artifactDetail"),
      status: "done",
      durationMs: 440,
    },
  ]);

  const [toolRows, setToolRows] = useState<ToolRunRow[]>([
    {
      id: "t-switch",
      toolName: "agent.act",
      summary: `${canaryLabel} → true`,
      status: "success",
      durationMs: 12,
      args: { ref: canaryLabel, action: "setChecked", args: [true] },
      result: { ok: true, checked: true, selectorCount: 0 },
    },
    {
      id: "t-slider",
      toolName: "agent.act",
      summary: `${trafficLabel} → 65%`,
      status: "success",
      durationMs: 16,
      args: { ref: trafficLabel, action: "setValue", args: [65] },
      result: { ok: true, value: 65, unit: "percent" },
    },
    {
      id: "t-artifact",
      toolName: "artifact.promote",
      summary: "ReleaseCard → v2",
      status: "success",
      durationMs: 28,
      args: { artifact: "ReleaseCard", version: "v2", checks: ["agent-snapshot"] },
      result: { version: "v2", operableControls: 2 },
    },
  ]);

  const [streamText, setStreamText] = useState(
    t("scenarios.canary.response", { traffic: 65 }),
  );
  const [streamRunKey, setStreamRunKey] = useState(0);
  const [streamVisible, setStreamVisible] = useState(true);
  const [streamInstant, setStreamInstant] = useState(true);
  const [actionCount, setActionCount] = useState(2);

  const runIdRef = useRef(0);
  const isRunning = phase === "thinking" || phase === "acting" || phase === "streaming";

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
    };
  }, []);

  const ensureAudioEnabled = () => {
    if (!soundEnabled) {
      setSoundEnabled(true);
    }
  };

  const stopRun = () => {
    runIdRef.current += 1;
    setActiveControl(null);
    setReasoningStatus("done");
    setPhase("idle");
  };

  const runScenario = async (
    scenario: ScenarioId,
    customText?: string,
    opts?: { resetFirst?: boolean },
  ) => {
    const id = ++runIdRef.current;
    ensureAudioEnabled();
    clickSound.play();

    const target =
      scenario === "canary"
        ? {
            prompt: t("scenarios.canary.prompt"),
            canary: true,
            traffic: 65,
            version: "v2" as const,
            response: t("scenarios.canary.response", { traffic: 65 }),
          }
        : scenario === "rollback"
          ? {
              prompt: t("scenarios.rollback.prompt"),
              canary: false,
              traffic: 0,
              version: "v1" as const,
              response: t("scenarios.rollback.response"),
            }
          : (() => {
              const parsed = parseCustomPrompt(customText ?? "");
              return {
                prompt: customText?.trim() || t("scenarios.canary.prompt"),
                canary: parsed.canary,
                traffic: parsed.traffic,
                version: parsed.version,
                response: parsed.canary
                  ? t("scenarios.canary.response", { traffic: parsed.traffic })
                  : t("scenarios.rollback.response"),
              };
            })();

    // Ensure the live UI SDK preview pane is mounted before createAgent().act() runs.
    if (artifactMode === "code") {
      setArtifactMode("split");
      await nextFrame();
    }

    if (opts?.resetFirst) {
      setCanary(false);
      setTraffic(20);
      setPromoted(false);
      setArtifactVersion("v1");
      await nextFrame();
    } else if (scenario === "canary") {
      setPromoted(false);
      if (canary && traffic === 65 && artifactVersion === "v2") {
        setCanary(false);
        setTraffic(20);
        setArtifactVersion("v1");
        await nextFrame();
      }
    }

    if (runIdRef.current !== id) return;

    setUserPrompt(target.prompt);
    setPhase("thinking");
    setStreamVisible(false);
    setStreamInstant(false);
    setActiveControl(null);

    // Stage 1: Live ReasoningTrace shimmer + progressive hairline steps
    const startedAt = performance.now();
    setReasoningStatus("thinking");
    setReasoningSteps([
      {
        id: "inspect",
        title: t("steps.inspectTitle"),
        detail: t("steps.inspectDetail"),
        status: "running",
      },
    ]);
    setToolRows([
      {
        id: "t-switch",
        toolName: "agent.act",
        summary: `${canaryLabel} → ${String(target.canary)}`,
        status: "pending",
        args: { ref: canaryLabel, action: "setChecked", args: [target.canary] },
      },
      {
        id: "t-slider",
        toolName: "agent.act",
        summary: `${trafficLabel} → ${target.traffic}%`,
        status: "pending",
        args: { ref: trafficLabel, action: "setValue", args: [target.traffic] },
      },
      {
        id: "t-artifact",
        toolName: "artifact.promote",
        summary: `ReleaseCard → ${target.version}`,
        status: "pending",
        args: {
          artifact: "ReleaseCard",
          version: target.version,
          checks: ["agent-snapshot"],
        },
      },
    ]);

    await sleep(scaledDelay(700, reduced));
    if (runIdRef.current !== id) return;

    setReasoningSteps([
      {
        id: "inspect",
        title: t("steps.inspectTitle"),
        detail: t("steps.inspectDetail"),
        status: "done",
        durationMs: 320,
      },
      {
        id: "act",
        title: t("steps.actTitle"),
        detail: t("steps.actDetail", { traffic: target.traffic }),
        status: "running",
      },
    ]);

    await sleep(scaledDelay(850, reduced));
    if (runIdRef.current !== id) return;

    const thinkMs = Math.max(900, Math.round(performance.now() - startedAt));
    setReasoningDurationMs(thinkMs);
    setReasoningSteps([
      {
        id: "inspect",
        title: t("steps.inspectTitle"),
        detail: t("steps.inspectDetail"),
        status: "done",
        durationMs: 320,
      },
      {
        id: "act",
        title: t("steps.actTitle"),
        detail: t("steps.actDetail", { traffic: target.traffic }),
        status: "done",
        durationMs: 640,
      },
      {
        id: "artifact",
        title: t("steps.artifactTitle", { version: target.version }),
        detail: t("steps.artifactDetail"),
        status: "done",
        durationMs: 440,
      },
    ]);
    setReasoningStatus("done");
    tickSound.play({ pitch: 0.96 });

    // Stage 2: Real UI SDK createAgent().act() execution against mounted DOM controls
    setPhase("acting");
    await sleep(scaledDelay(320, reduced));
    if (runIdRef.current !== id) return;

    // Step 2a: Switch via createAgent().act()
    setActiveControl(canaryLabel);
    setToolRows((rows) =>
      rows.map((r) => (r.id === "t-switch" ? { ...r, status: "running" } : r)),
    );
    await sleep(scaledDelay(360, reduced));
    if (runIdRef.current !== id) return;

    const t0 = performance.now();
    const switchResult = await getWorkbenchAgent().act({
      steps: [{ ref: canaryLabel, action: "setChecked", args: [target.canary] }],
    });
    const switchMs = Math.max(8, Math.round(performance.now() - t0));
    if (runIdRef.current !== id) return;
    if (target.canary) {
      toggleOnSound.play();
    } else {
      tickSound.play({ pitch: 0.85 });
    }

    setToolRows((rows) =>
      rows.map((r) =>
        r.id === "t-switch"
          ? {
              ...r,
              status: switchResult.ok ? "success" : "error",
              durationMs: switchMs,
              result: {
                ok: switchResult.ok,
                checked: target.canary,
                selectorCount: 0,
              },
            }
          : r,
      ),
    );

    await sleep(scaledDelay(520, reduced));
    if (runIdRef.current !== id) return;

    // Step 2b: Slider via createAgent().act()
    setActiveControl(trafficLabel);
    setToolRows((rows) =>
      rows.map((r) => (r.id === "t-slider" ? { ...r, status: "running" } : r)),
    );
    await sleep(scaledDelay(360, reduced));
    if (runIdRef.current !== id) return;

    const t1 = performance.now();
    const sliderResult = await getWorkbenchAgent().act({
      steps: [{ ref: trafficLabel, action: "setValue", args: [target.traffic] }],
    });
    const sliderMs = Math.max(10, Math.round(performance.now() - t1));
    if (runIdRef.current !== id) return;
    detentSound.play({ pitch: target.traffic >= 50 ? 1.08 : 0.92 });

    setToolRows((rows) =>
      rows.map((r) =>
        r.id === "t-slider"
          ? {
              ...r,
              status: sliderResult.ok ? "success" : "error",
              durationMs: sliderMs,
              result: {
                ok: sliderResult.ok,
                value: target.traffic,
                unit: "percent",
              },
            }
          : r,
      ),
    );
    setActionCount(2);

    await sleep(scaledDelay(520, reduced));
    if (runIdRef.current !== id) return;

    // Step 2c: ArtifactSplitView version promotion
    setActiveControl(null);
    setToolRows((rows) =>
      rows.map((r) => (r.id === "t-artifact" ? { ...r, status: "running" } : r)),
    );
    await sleep(scaledDelay(420, reduced));
    if (runIdRef.current !== id) return;

    setArtifactVersion(target.version);
    popInSound.play();
    setToolRows((rows) =>
      rows.map((r) =>
        r.id === "t-artifact"
          ? {
              ...r,
              status: "success",
              durationMs: 28,
              result: {
                version: target.version,
                operableControls: 2,
              },
            }
          : r,
      ),
    );

    await sleep(scaledDelay(360, reduced));
    if (runIdRef.current !== id) return;

    // Stage 3: StreamingText Markdown summary with blur-in reveal
    setPhase("streaming");
    setStreamText(target.response);
    setStreamInstant(false);
    setStreamRunKey((k) => k + 1);
    setStreamVisible(true);
  };

  const livePreviewNode = (
    <ReleaseCardPreview
      version={artifactVersion === "v2" ? "v2" : "v1"}
      canary={canary}
      traffic={traffic}
      promoted={promoted}
      activeControl={activeControl}
      canaryLabel={canaryLabel}
      trafficLabel={trafficLabel}
      onCanaryChange={(next) => setCanary(next)}
      onTrafficChange={(next) => setTraffic(next)}
      onPromote={() => {
        setPromoted(true);
        successChimeSound.play();
      }}
    />
  );

  const artifactVersions: ArtifactVersion[] = [
    {
      id: "v1",
      label: "v1",
      filename: "release-card.tsx",
      code: RELEASE_CARD_V1_CODE,
      preview: livePreviewNode,
    },
    {
      id: "v2",
      label: "v2",
      filename: "release-card.tsx",
      code: RELEASE_CARD_V2_CODE,
      preview: livePreviewNode,
    },
  ];

  const dotStatus: StatusDotState = isRunning ? "syncing" : "online";
  const statusCopy =
    phase === "thinking"
      ? t("status.thinking")
      : phase === "acting"
        ? t("status.acting")
        : phase === "streaming"
          ? t("status.streaming")
          : t("status.ready", { count: actionCount });

  return (
    <div
      data-workbench-phase={phase}
      className={cn(
        "overflow-hidden bg-card",
        embedded ? "" : "rounded-2xl border border-border shadow-xs",
        className,
      )}
    >
      {/* Top workbench bar */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b border-border bg-surface-2/35 px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <StatusDot status={dotStatus} showLabel={false} />
          <span className="text-xs font-medium text-foreground">{t("bar.title")}</span>
          <span className="shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
            {t("bar.scripted")}
          </span>
          <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">·</span>
          <span className="truncate font-mono text-[11px] text-muted-foreground">
            {statusCopy}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant="primary"
            sound
            disabled={isRunning}
            onClick={() => void runScenario("canary", undefined, { resetFirst: true })}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <Sparkles aria-hidden="true" className="size-3" />
            <span>{t("bar.runCanary")}</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            sound
            disabled={isRunning}
            onClick={() => void runScenario("rollback")}
            className="h-7 px-2.5 text-xs"
          >
            {t("bar.runRollback")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            sound
            aria-label={t("bar.replayAria")}
            disabled={isRunning}
            onClick={() => void runScenario("canary", undefined, { resetFirst: true })}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
          </Button>

          {!embedded ? <SpeedQuickToggle className="ml-1" /> : null}

          <button
            type="button"
            aria-label={soundEnabled ? t("bar.soundOn") : t("bar.soundOff")}
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {soundEnabled ? (
              <Volume2 aria-hidden="true" className="size-3 text-foreground" />
            ) : (
              <VolumeX aria-hidden="true" className="size-3 text-ink-3" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? t("bar.audioOnLabel") : t("bar.audioOffLabel")}
            </span>
          </button>
        </div>
      </div>

      {/* Main 12-column split workbench */}
      <div className="grid grid-cols-1 divide-y divide-border lg:h-[548px] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left pane: Live AI Agent Conversation */}
        <div className="flex min-h-0 min-w-0 flex-col justify-between bg-background lg:col-span-5">
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-5">
            {/* User prompt bubble */}
            <div className="flex justify-end">
              <div className="max-w-[92%] rounded-2xl rounded-tr-sm border border-border bg-card px-3.5 py-2 text-[13px] leading-relaxed text-foreground">
                {userPrompt}
              </div>
            </div>

            {/* ReasoningTrace */}
            <ReasoningTrace
              variant="ghost"
              autoCollapse
              sound
              status={reasoningStatus}
              durationMs={reasoningStatus === "thinking" ? undefined : reasoningDurationMs}
              steps={reasoningSteps}
            />

            {/* ToolCallGroup executing real UI SDK actions */}
            <ToolCallGroup>
              {toolRows.map((row) => (
                <ToolCallCard
                  key={row.id}
                  toolName={row.toolName}
                  summary={row.summary}
                  status={row.status}
                  durationMs={row.durationMs}
                  args={row.args}
                  result={row.result}
                  defaultTab="result"
                  sound
                />
              ))}
            </ToolCallGroup>

            {/* StreamingText with zero-dependency Markdown + blur mist reveal */}
            {streamVisible ? (
              <div className="pt-0.5">
                <StreamingText
                  key={streamRunKey}
                  text={streamText}
                  markdown
                  effect="blur"
                  cursor="dot"
                  intervalMs={26}
                  instant={streamInstant}
                  sound
                  onComplete={() => {
                    setPhase("done");
                    if (!streamInstant) {
                      successChimeSound.play();
                    }
                  }}
                />
              </div>
            ) : null}
          </div>

          {/* Bottom live AiPromptInput */}
          <div className="border-t border-border/80 bg-card/45 p-3.5">
            <AiPromptInput
              value={draftPrompt}
              onValueChange={setDraftPrompt}
              status={isRunning ? "streaming" : "idle"}
              attachments={attachments}
              onRemoveAttachment={(id) =>
                setAttachments((current) => current.filter((item) => item.id !== id))
              }
              sound
              labels={{
                placeholder: t("composer.placeholder"),
              }}
              onSubmit={(value) => {
                setDraftPrompt("");
                void runScenario("custom", value);
              }}
              onStop={stopRun}
            />
          </div>
        </div>

        {/* Right pane: Live ArtifactSplitView + real createAgent().snapshot() strip */}
        <div className="flex min-h-0 min-w-0 flex-col justify-between bg-background lg:col-span-7">
          <ArtifactSplitView
            title="ReleaseCard"
            versions={artifactVersions}
            versionId={artifactVersion}
            onVersionChange={setArtifactVersion}
            mode={artifactMode}
            onModeChange={setArtifactMode}
            defaultLayout={[45, 55]}
            sound
            className="min-h-0 flex-1 rounded-none border-0 shadow-none [&>div:last-child]:h-auto [&>div:last-child]:min-h-[21rem] [&>div:last-child]:flex-1"
          />

          {/* Live createAgent().snapshot() telemetry strip */}
          <div className="border-t border-border bg-card/55 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium text-foreground">
                createAgent().snapshot()
              </span>
              <span className="font-mono text-[10.5px] text-ink-3">
                @ui-sdk/react/agent · {t("snapshot.zeroSelectors")}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {snapshotEntries.length > 0 ? (
                snapshotEntries.map((entry) => {
                  const label = entry.label ?? entry.component;
                  const isActive = activeControl === label;
                  const stateText =
                    typeof entry.checked === "boolean"
                      ? entry.checked
                        ? t("snapshot.on")
                        : t("snapshot.off")
                      : typeof entry.value === "number"
                        ? `${entry.value}%`
                        : String(entry.value ?? "");
                  const actions = Array.isArray(entry.actions)
                    ? (entry.actions as string[]).slice(0, 2)
                    : [];

                  return (
                    <div
                      key={entry.ref ?? label}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors duration-200",
                        isActive
                          ? "border-fader-accent/60 bg-fader-accent/10"
                          : "border-border bg-background/90",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10.5px] text-ink-3">
                            {entry.component}
                          </span>
                          <span className="truncate text-xs font-medium text-foreground">
                            {label}
                          </span>
                        </div>
                        {actions.length > 0 ? (
                          <p className="mt-0.5 truncate font-mono text-[10px] text-ink-3">
                            {actions.join(", ")}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-medium text-foreground tabular-nums">
                        {stateText}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full rounded-lg border border-border bg-background/80 px-3 py-2 font-mono text-[11px] text-ink-3">
                  {t("snapshot.mountHint")}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar: component pills + install/route CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/70 px-4 py-2.5 text-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {WORKBENCH_COMPONENTS.map((item) => (
            <Link
              key={item.slug}
              href={`/components/${item.slug}`}
              className="inline-flex items-center rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <CopyButton
            text={INSTALL_ALL_AI_CMD}
            label={t("footer.copyAll")}
            className="h-7 rounded-lg border border-border bg-background px-2.5 text-[11.5px] font-medium text-foreground shadow-none hover:border-border-strong hover:bg-surface-2"
          />
          {embedded ? (
            <Link
              href="/workbench"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[11.5px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span>{t("footer.openFull")}</span>
              <ArrowUpRight aria-hidden="true" className="size-3" />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
