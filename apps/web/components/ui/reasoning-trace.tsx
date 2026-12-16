"use client";

import {
  type CollapsibleController,
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { AlertCircle, ChevronRight, Sparkles } from "lucide-react";
import { type ComponentProps, cloneElement, type ReactNode, useEffect, useRef, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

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
export type ReasoningTraceVariant = "ghost" | "surface";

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

export type ReasoningTraceProps = Omit<
  ComponentProps<typeof UiCollapsible>,
  "children" | "controller"
> & {
  /** Opens and closes the panel from anywhere. Create one with `createCollapsibleController()` from `@ui-sdk/react/collapsible`. */
  controller?: CollapsibleController;
  /** Overall reasoning lifecycle state controlling header indicator and label. Default: "done" */
  status?: ReasoningStatus;
  /** Visual chrome style (`"ghost"` inline Claude/ChatGPT style or `"surface"` framed card). Default: "ghost" */
  variant?: ReasoningTraceVariant;
  /** Total elapsed reasoning duration in milliseconds displayed in the header. */
  durationMs?: number;
  /** Optional custom header summary overriding the default status text. */
  summary?: ReactNode;
  /** Optional structured reasoning steps rendered along the left hairline rail. */
  steps?: ReasoningStep[];
  /** Freeform reasoning prose or markdown content rendered inside the collapsible rail. */
  children?: ReactNode;
  /** Maximum height of the scrollable reasoning viewport in pixels while thinking. Default: 192 */
  maxHeight?: number;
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
 * Weightless collapsible AI reasoning disclosure built on `@ui-sdk/react/collapsible`.
 * Defaults to an inline borderless Claude/ChatGPT-style trigger (`"Thought for 2.4s"`)
 * with sweeping shimmer while thinking, soft-masked vertical hairline rail for prose
 * or step traces, optional auto-collapse, and full UI SDK agent operability.
 */
export function ReasoningTrace({
  status = "done",
  variant = "ghost",
  durationMs,
  summary,
  steps = [],
  children,
  maxHeight = 192,
  autoCollapse = false,
  sound = false,
  labels,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  render,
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
      // UI SDK names the root "collapsible" and only lets the rendered element change that.
      render={
        typeof render === "function"
          ? (part, state) => render({ ...part, "data-slot": "reasoning-trace" }, state)
          : cloneElement(render ?? <div />, { "data-slot": "reasoning-trace" })
      }
      data-status={status}
      data-variant={variant}
      className={withClasses(
        className,
        "flex w-full flex-col",
        !isGhost && "overflow-hidden rounded-xl border border-border bg-card/85 shadow-xs",
        "data-[disabled]:opacity-60",
      )}
    >
      <UiCollapsibleTrigger
        className={cn(
          "group/reasoning flex cursor-pointer select-none items-center gap-2 text-left text-[13px] font-medium",
          "transition-[background-color,color] duration-150 ease-[var(--ease-fader-out)]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "data-[disabled]:cursor-not-allowed data-[disabled]:text-muted-foreground",
          isGhost
            ? "w-fit rounded-md py-1 pr-1.5 pl-0.5 text-muted-foreground hover:text-foreground"
            : "w-full justify-between px-3.5 py-2.5 text-foreground hover:bg-surface-2/50",
        )}
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          {status === "thinking" ? (
            <span
              aria-hidden="true"
              className="relative flex size-3.5 shrink-0 items-center justify-center"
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
              className="size-3.5 shrink-0 text-ink-3 transition-colors group-hover/reasoning:text-foreground"
            />
          )}
          <span
            className={cn(
              "truncate tabular-nums",
              status === "thinking"
                ? SHIMMER_TEXT_CLASS
                : status === "error"
                  ? "text-destructive"
                  : isGhost
                    ? "text-muted-foreground transition-colors group-hover/reasoning:text-foreground group-data-[open]/reasoning:text-foreground"
                    : "text-foreground",
            )}
          >
            {summary ?? defaultSummary}
          </span>
        </span>

        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-3.5 shrink-0 text-ink-3",
            "transition-[rotate,color,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
            "group-hover/reasoning:text-foreground group-data-[open]/reasoning:rotate-90 group-data-[open]/reasoning:text-foreground",
            "motion-reduce:transition-none",
          )}
        />
      </UiCollapsibleTrigger>

      <UiCollapsiblePanel
        className={cn(
          "h-(--collapsible-panel-height) overflow-hidden text-[13px] leading-relaxed text-muted-foreground opacity-100",
          "transition-[height,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
          "data-starting-style:h-0 data-starting-style:opacity-0",
          "data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-[var(--accordion-exit-ms)] data-ending-style:ease-[var(--ease-fader-out)]",
          "motion-reduce:transition-none",
          !isGhost && "border-t border-border/70 data-starting-style:border-t-transparent",
        )}
      >
        <div
          style={status === "thinking" ? { maxHeight } : undefined}
          className={cn(
            "overflow-y-auto",
            status === "thinking" &&
              "[mask-image:linear-gradient(to_bottom,black_calc(100%-22px),transparent)]",
            isGhost ? "pt-1.5 pb-1 pl-[7px]" : "px-4 py-3",
          )}
        >
          <div
            className={cn(
              "flex flex-col gap-3",
              isGhost && "border-l border-border pl-4",
            )}
          >
            {children ? (
              <div className="flex flex-col gap-2 text-[13px] leading-[1.65] text-muted-foreground">
                {children}
              </div>
            ) : null}

            {steps.length > 0 ? (
              <ol
                aria-label={`${steps.length} ${t(steps.length === 1 ? "stepLabel" : "stepsLabel")}`}
                className={cn(
                  "flex flex-col gap-2.5",
                  !isGhost &&
                    "relative pl-4 before:absolute before:top-2 before:bottom-2 before:left-[3px] before:w-px before:bg-border",
                )}
              >
                {steps.map((step) => {
                  const stepStatus = step.status ?? "done";
                  return (
                    <li key={step.id} className="relative flex flex-col gap-0.5">
                      {!isGhost ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute top-[7px] -left-4 size-[7px] rounded-full",
                            stepStatus === "running" &&
                              "bg-foreground animate-pulse motion-reduce:animate-none",
                            stepStatus === "done" && "bg-border-strong",
                            stepStatus === "error" && "bg-destructive",
                            stepStatus === "pending" && "border border-border-strong bg-card",
                          )}
                        />
                      ) : null}

                      <div className="flex items-baseline justify-between gap-3">
                        <span
                          className={cn(
                            "text-[12.5px] font-medium leading-snug",
                            stepStatus === "running"
                              ? SHIMMER_TEXT_CLASS
                              : stepStatus === "pending"
                                ? "text-ink-3"
                                : stepStatus === "error"
                                  ? "text-destructive"
                                  : "text-foreground/90",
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
                            "text-[12.5px] leading-relaxed",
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
          </div>
        </div>
      </UiCollapsiblePanel>
    </UiCollapsible>
  );
}
