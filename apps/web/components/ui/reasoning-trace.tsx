"use client";

import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { AlertCircle, Check, ChevronDown, Sparkles } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `ReasoningTrace`. */
export const reasoningTraceMessages = {
  thinking: "Thinking…",
  thought: "Thought",
  thoughtFor: "Thought for",
  failed: "Reasoning interrupted",
  stepsLabel: "steps",
  stepLabel: "step",
};

/** Execution status of the reasoning trace or an individual step. */
export type ReasoningStatus = "thinking" | "done" | "error";

/** Visual surface treatment of `ReasoningTrace`. */
export type ReasoningTraceVariant = "surface" | "ghost";

/** Structured reasoning step rendered inside `ReasoningTrace`. */
export type ReasoningStep = {
  /** Stable unique identifier for this step. */
  id: string;
  /** Short headline describing the reasoning step. */
  title: string;
  /** Optional body text or intermediate observation for this step. */
  detail?: string;
  /** Step status indicator. Default: "done" */
  status?: "pending" | "running" | "done" | "error";
  /** Optional step duration in milliseconds. */
  durationMs?: number;
};

export type ReasoningTraceProps = Omit<ComponentProps<typeof UiCollapsible>, "children"> & {
  /** Overall reasoning lifecycle state controlling header indicator and label. Default: "done" */
  status?: ReasoningStatus;
  /** Visual chrome style (`"surface"` framed card or `"ghost"` inline disclosure). Default: "surface" */
  variant?: ReasoningTraceVariant;
  /** Total elapsed reasoning duration in milliseconds displayed in the header. */
  durationMs?: number;
  /** Optional custom header summary overriding the default status text. */
  summary?: ReactNode;
  /** Structured timeline steps rendered inside the collapsible panel. */
  steps?: ReasoningStep[];
  /** Custom freeform content rendered inside the collapsible panel (or after steps). */
  children?: ReactNode;
  /** Automatically expand while `status === "thinking"` and collapse once done (when uncontrolled). Default: false */
  autoCollapse?: boolean;
  /** Play subtle tactile tick sound when toggling the trace panel. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof reasoningTraceMessages>;
};

const SHIMMER_TEXT_CLASS =
  "bg-[linear-gradient(110deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-foreground";

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Collapsible AI chain-of-thought and step trace built on `@ui-sdk/react/collapsible`.
 * Pairs sweeping shimmer typography during active thinking with a clean hairline step
 * timeline, optional auto-collapse, opt-in tick audio, and native UI SDK agent disclosure.
 */
export function ReasoningTrace({
  status = "done",
  variant = "surface",
  durationMs,
  summary,
  steps = [],
  children,
  autoCollapse = false,
  sound = false,
  labels,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: ReasoningTraceProps) {
  const t = useMessages("reasoning-trace", reasoningTraceMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound });

  const [autoOpen, setAutoOpen] = useState<boolean>(
    defaultOpen || (autoCollapse && status === "thinking"),
  );
  const prevStatusRef = useRef<ReasoningStatus>(status);

  useEffect(() => {
    if (!autoCollapse || open !== undefined) {
      prevStatusRef.current = status;
      return;
    }
    if (status === "thinking" && prevStatusRef.current !== "thinking") {
      setAutoOpen(true);
    } else if (status === "done" && prevStatusRef.current === "thinking") {
      setAutoOpen(false);
    }
    prevStatusRef.current = status;
  }, [autoCollapse, open, status]);

  const defaultSummary =
    status === "thinking"
      ? durationMs !== undefined && durationMs > 0
        ? `${t("thinking")} ${formatDuration(durationMs)}`
        : t("thinking")
      : status === "error"
        ? t("failed")
        : durationMs !== undefined
          ? `${t("thoughtFor")} ${formatDuration(durationMs)}`
          : t("thought");

  const resolvedOpen = open !== undefined ? open : autoCollapse ? autoOpen : undefined;
  const resolvedDefaultOpen = resolvedOpen === undefined ? defaultOpen : undefined;
  const isGhost = variant === "ghost";

  return (
    <UiCollapsible
      {...props}
      open={resolvedOpen}
      defaultOpen={resolvedDefaultOpen}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (details.canceled) return;
        if (open === undefined && autoCollapse) {
          setAutoOpen(next);
        }
        if (sound) {
          playTick({ pitch: next ? 1.08 : 0.92 });
        }
      }}
      data-slot="reasoning-trace"
      data-status={status}
      data-variant={variant}
      className={cn(
        "flex w-full flex-col overflow-hidden",
        isGhost
          ? "bg-transparent"
          : "rounded-xl border border-border bg-card/90 shadow-xs",
        "data-[disabled]:opacity-60",
        className,
      )}
    >
      <UiCollapsibleTrigger
        className={cn(
          "group/reasoning flex w-full cursor-pointer select-none items-center justify-between gap-3 text-left text-[13px] font-medium text-foreground",
          "transition-[background-color,color] duration-150 ease-[var(--ease-fader-out)]",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          "data-[disabled]:cursor-not-allowed data-[disabled]:text-muted-foreground",
          isGhost
            ? "rounded-lg px-2 py-1.5 hover:bg-surface-2/60"
            : "px-3.5 py-2.5 hover:bg-surface-2/50",
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {status === "thinking" ? (
            <span
              aria-hidden="true"
              className="relative flex size-4 shrink-0 items-center justify-center"
            >
              <span className="absolute size-3 rounded-full bg-foreground/20 animate-ping motion-reduce:hidden" />
              <span className="relative size-1.5 rounded-full bg-foreground" />
            </span>
          ) : status === "error" ? (
            <AlertCircle
              aria-hidden="true"
              className="size-3.5 shrink-0 text-destructive"
            />
          ) : (
            <Sparkles
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover/reasoning:text-foreground"
            />
          )}
          <span
            className={cn(
              "truncate tabular-nums",
              status === "thinking" ? SHIMMER_TEXT_CLASS : "text-foreground",
            )}
          >
            {summary ?? defaultSummary}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {steps.length > 0 ? (
            <span className="font-mono text-[11px] font-normal text-ink-3 tabular-nums">
              {steps.length} {steps.length === 1 ? t("stepLabel") : t("stepsLabel")}
            </span>
          ) : null}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-ink-3",
              "transition-[rotate,color] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
              "group-hover/reasoning:text-foreground group-data-[open]/reasoning:rotate-180 group-data-[open]/reasoning:text-foreground",
              "motion-reduce:transition-none",
            )}
          />
        </span>
      </UiCollapsibleTrigger>

      <UiCollapsiblePanel
        className={cn(
          "h-(--collapsible-panel-height) overflow-hidden text-xs leading-relaxed text-muted-foreground opacity-100",
          "transition-[height,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
          "data-starting-style:h-0 data-starting-style:opacity-0",
          "data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-[var(--accordion-exit-ms)] data-ending-style:ease-[var(--ease-fader-out)]",
          "motion-reduce:transition-none",
          !isGhost && "border-t border-border/70 data-starting-style:border-t-transparent",
        )}
      >
        <div className={cn("flex flex-col gap-3", isGhost ? "px-2 pt-2 pb-1" : "px-4 py-3.5")}>
          {steps.length > 0 ? (
            <ol className="relative flex flex-col gap-3.5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-border">
              {steps.map((step) => {
                const stepStatus = step.status ?? "done";
                return (
                  <li key={step.id} className="relative flex flex-col gap-1">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-[2px] -left-6 flex size-[15px] items-center justify-center rounded-full border",
                        isGhost ? "bg-background" : "bg-card",
                        stepStatus === "running" && "border-foreground/60 text-foreground",
                        stepStatus === "done" && "border-border-strong bg-surface-2 text-foreground",
                        stepStatus === "error" && "border-destructive/60 bg-destructive/10 text-destructive",
                        stepStatus === "pending" && "border-border text-ink-3",
                      )}
                    >
                      {stepStatus === "done" ? (
                        <Check className="size-2.5 stroke-[2.5]" />
                      ) : stepStatus === "running" ? (
                        <span className="size-1.5 rounded-full bg-foreground animate-pulse motion-reduce:animate-none" />
                      ) : stepStatus === "error" ? (
                        <span className="size-1.5 rounded-full bg-destructive" />
                      ) : (
                        <span className="size-1 rounded-full bg-border-strong" />
                      )}
                    </span>

                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        className={cn(
                          "text-[12.5px] font-medium leading-snug",
                          stepStatus === "running"
                            ? SHIMMER_TEXT_CLASS
                            : stepStatus === "pending"
                              ? "text-ink-3"
                              : "text-foreground",
                        )}
                      >
                        {step.title}
                      </span>
                      {step.durationMs !== undefined ? (
                        <span className="shrink-0 font-mono text-[11px] text-ink-3 tabular-nums">
                          {formatDuration(step.durationMs)}
                        </span>
                      ) : null}
                    </div>
                    {step.detail ? (
                      <p
                        className={cn(
                          "text-xs leading-relaxed",
                          stepStatus === "pending" ? "text-ink-3/80" : "text-muted-foreground",
                        )}
                      >
                        {step.detail}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          ) : null}
          {children}
        </div>
      </UiCollapsiblePanel>
    </UiCollapsible>
  );
}
