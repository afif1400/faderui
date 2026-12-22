"use client";

import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
  createCollapsibleController,
} from "@ui-sdk/react/collapsible";
import {
  Tabs as UiTabs,
  TabsList as UiTabsList,
  TabsPanel as UiTabsPanel,
  TabsTab as UiTabsTab,
} from "@ui-sdk/react/tabs";
import { AlertCircle, Check, ChevronRight, Copy, Loader2, X } from "lucide-react";
import {
  cloneElement,
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createCollapsibleController };

/** Default English labels for `ToolCallCard`. */
export const toolCallCardMessages = {
  pending: "Queued",
  running: "Running",
  success: "Done",
  error: "Failed",
  argsTab: "Arguments",
  resultTab: "Result",
  payloadTabsLabel: "Tool payload views",
  copyPayload: "Copy payload JSON",
  copyButton: "Copy",
  copied: "Copied",
  copyFailed: "Copy failed",
  emptyPayload: "No payload recorded.",
};

/** Execution lifecycle status of an AI tool call. */
export type ToolCallStatus = "pending" | "running" | "success" | "error";

const ToolCallGroupContext = createContext(false);

export type ToolCallGroupProps = ComponentProps<"div">;

/**
 * Hairline-divided container that stacks sequential `ToolCallCard` rows into a single
 * compact agent execution trace (Cursor / Claude Code style).
 */
export function ToolCallGroup({ className, children, ...props }: ToolCallGroupProps) {
  return (
    <ToolCallGroupContext.Provider value={true}>
      <div
        {...props}
        data-slot="tool-call-group"
        className={cn(
          "flex w-full flex-col divide-y divide-border/80 overflow-hidden rounded-xl border border-border bg-card/90 shadow-xs",
          className,
        )}
      >
        {children}
      </div>
    </ToolCallGroupContext.Provider>
  );
}

export type ToolCallCardProps = Omit<ComponentProps<typeof UiCollapsible>, "children"> & {
  /** Monospace identifier of the invoked tool (e.g., `get_component_docs`). */
  toolName: string;
  /** Optional target path, symbol, or concise result summary shown inline beside the tool name. */
  summary?: string;
  /** Lifecycle status controlling the leading status indicator and shimmer state. Default: "success" */
  status?: ToolCallStatus;
  /** Execution duration in milliseconds displayed on the right of the row. */
  durationMs?: number;
  /** Structured arguments object or serialized string shown in the Arguments tab. */
  args?: unknown;
  /** Structured return value or serialized string shown in the Result tab. */
  result?: unknown;
  /** Error message shown in the Result tab in place of `result`, with error styling when `status` is `"error"`. */
  error?: string;
  /** Initial active payload tab when expanded. Default: "args" */
  defaultTab?: "args" | "result";
  /** Play subtle tactile tick and copy confirmation sounds. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof toolCallCardMessages>;
};

const SHIMMER_TEXT_CLASS =
  "bg-[linear-gradient(110deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-foreground";

function formatPayload(value: unknown): string {
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

const JSON_TOKEN_RE =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\],:])/g;

function highlightJson(source: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;
  JSON_TOKEN_RE.lastIndex = 0;

  let match = JSON_TOKEN_RE.exec(source);
  while (match !== null) {
    const start = match.index;
    const raw = match[0];
    if (start > cursor) {
      nodes.push(source.slice(cursor, start));
    }

    if (match[2]) {
      const colonIdx = raw.lastIndexOf(":");
      const keyPart = raw.slice(0, colonIdx);
      const restPart = raw.slice(colonIdx);
      nodes.push(
        <span key={`k-${tokenIndex}`} className="text-muted-foreground">
          {keyPart}
        </span>,
        <span key={`c-${tokenIndex}`} className="text-ink-3">
          {restPart}
        </span>,
      );
      cursor = start + raw.length;
      tokenIndex += 1;
      match = JSON_TOKEN_RE.exec(source);
      continue;
    }

    let cls = "text-foreground";
    if (raw.startsWith('"')) {
      cls = "text-foreground";
    } else if (raw === "true" || raw === "false" || raw === "null" || /^-?\d/.test(raw)) {
      cls = "text-sky";
    } else {
      cls = "text-ink-3";
    }

    nodes.push(
      <span key={`t-${tokenIndex}`} className={cls}>
        {raw}
      </span>,
    );
    cursor = start + raw.length;
    tokenIndex += 1;
    match = JSON_TOKEN_RE.exec(source);
  }

  if (cursor < source.length) {
    nodes.push(source.slice(cursor));
  }
  return nodes;
}

/**
 * Compact expandable AI tool execution row built on `@ui-sdk/react/collapsible` and
 * `@ui-sdk/react/tabs`. Pairs a low-chrome scannable trace row (leading status cue,
 * monospace tool name, inline target chip, tabular latency) with a recessed syntax-tinted
 * Arguments / Result inspector. Stack multiple rows seamlessly inside `ToolCallGroup`.
 */
export function ToolCallCard({
  toolName,
  summary,
  status = "success",
  durationMs,
  args,
  result,
  error,
  defaultTab = "args",
  sound = false,
  labels,
  open,
  defaultOpen = false,
  onOpenChange,
  render,
  className,
  ...props
}: ToolCallCardProps) {
  const inGroup = useContext(ToolCallGroupContext);
  const t = useMessages("tool-call-card", toolCallCardMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound });
  const playClick = useSound(clickSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });

  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const argsText = formatPayload(args);
  const resultText = error ?? formatPayload(result);
  const currentPayload = activeTab === "result" ? resultText : argsText;

  const handleCopy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(currentPayload);
    } catch {
      // Refused, or missing outside a secure context: nothing was copied, so say that.
      next = "failed";
    }
    setCopyState(next);
    if (sound && next === "copied") playConfirm();
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState("idle"), 1600);
  };

  return (
    <UiCollapsible
      {...props}
      open={open}
      defaultOpen={open === undefined ? defaultOpen : undefined}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (details.canceled) return;
        if (sound) playTick({ pitch: next ? 1.06 : 0.92 });
      }}
      // UI SDK names the root "collapsible" and only lets the rendered element change that.
      render={
        typeof render === "function"
          ? (part, state) => render({ ...part, "data-slot": "tool-call-card" }, state)
          : cloneElement(render ?? <div />, { "data-slot": "tool-call-card" })
      }
      data-status={status}
      className={withClasses(
        className,
        "flex w-full flex-col",
        !inGroup && "overflow-hidden rounded-xl border border-border bg-card/90 shadow-xs",
        "data-[disabled]:opacity-60",
      )}
    >
      <UiCollapsibleTrigger
        className={cn(
          "group/tool flex w-full cursor-pointer select-none items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs",
          "transition-[background-color,color] duration-150 ease-[var(--ease-fader-out)]",
          "hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-4 shrink-0 items-center justify-center"
          >
            {status === "running" ? (
              <Loader2 className="size-3.5 animate-spin text-foreground motion-reduce:animate-none" />
            ) : status === "success" ? (
              <Check className="size-3.5 stroke-[2.25] text-success" />
            ) : status === "error" ? (
              <AlertCircle className="size-3.5 text-destructive" />
            ) : (
              <span className="size-1.5 rounded-full bg-border-strong" />
            )}
          </span>

          <span
            className={cn(
              "truncate font-mono text-[12px] font-medium",
              status === "running"
                ? SHIMMER_TEXT_CLASS
                : status === "pending"
                  ? "text-muted-foreground"
                  : "text-foreground",
            )}
          >
            {toolName}
          </span>

          {summary ? (
            <span className="hidden max-w-[14rem] truncate rounded-full bg-surface-2/90 px-2 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline">
              {summary}
            </span>
          ) : null}
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {status === "error" ? (
            <span className="font-mono text-[11px] font-medium text-destructive">
              {t("error")}
            </span>
          ) : status === "running" ? (
            <span className="font-mono text-[11px] text-muted-foreground">{t("running")}</span>
          ) : status === "pending" ? (
            <span className="font-mono text-[11px] text-ink-3">{t("pending")}</span>
          ) : (
            <>
              {/* Sighted users read the check mark; screen readers get the status in the row's name. */}
              <span className="sr-only">{t("success")}</span>
              {durationMs !== undefined ? (
                <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                  {Math.round(durationMs)}ms
                </span>
              ) : null}
            </>
          )}

          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-ink-3 opacity-70",
              "transition-[rotate,color,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
              "group-hover/tool:text-foreground group-hover/tool:opacity-100 group-data-[open]/tool:rotate-90 group-data-[open]/tool:text-foreground group-data-[open]/tool:opacity-100",
              "motion-reduce:transition-none",
            )}
          />
        </span>
      </UiCollapsibleTrigger>

      <UiCollapsiblePanel
        className={cn(
          "h-(--collapsible-panel-height) overflow-hidden border-t border-border/75 bg-background/70 opacity-100",
          "transition-[height,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
          "data-starting-style:h-0 data-starting-style:border-t-transparent data-starting-style:opacity-0",
          "data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-[var(--accordion-exit-ms)] data-ending-style:ease-[var(--ease-fader-out)]",
          "motion-reduce:transition-none",
        )}
      >
        <UiTabs
          value={activeTab}
          onValueChange={(next) => {
            if (!next) return;
            setActiveTab(next);
            if (sound) playClick({ pitch: 1.04 });
          }}
          className="flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3">
            <UiTabsList
              aria-label={t("payloadTabsLabel")}
              className="inline-flex items-center gap-1"
            >
              <UiTabsTab
                value="args"
                className={cn(
                  "relative inline-flex h-9 cursor-pointer items-center px-2 text-[11.5px] font-medium text-muted-foreground transition-colors",
                  "hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  "data-[selected]:text-foreground",
                  "after:absolute after:right-2 after:bottom-0 after:left-2 after:h-[1.5px] after:rounded-full after:bg-transparent after:transition-colors",
                  "data-[selected]:after:bg-foreground",
                )}
              >
                {t("argsTab")}
              </UiTabsTab>
              <UiTabsTab
                value="result"
                className={cn(
                  "relative inline-flex h-9 cursor-pointer items-center px-2 text-[11.5px] font-medium text-muted-foreground transition-colors",
                  "hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  "data-[selected]:text-foreground",
                  "after:absolute after:right-2 after:bottom-0 after:left-2 after:h-[1.5px] after:rounded-full after:bg-transparent after:transition-colors",
                  "data-[selected]:after:bg-foreground",
                )}
              >
                {t("resultTab")}
              </UiTabsTab>
            </UiTabsList>

            <button
              type="button"
              aria-label={copyState === "copied" ? t("copied") : copyState === "failed" ? t("copyFailed") : t("copyPayload")}
              // An empty payload has nothing to copy.
              disabled={!currentPayload}
              onClick={() => void handleCopy()}
              className="inline-flex h-6 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 font-mono text-[11px] text-ink-3 transition-colors enabled:hover:bg-surface-2 enabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default"
            >
              {copyState === "copied" ? (
                <Check className="size-3 text-success" aria-hidden="true" />
              ) : copyState === "failed" ? (
                <X className="size-3 text-destructive" aria-hidden="true" />
              ) : (
                <Copy className="size-3" aria-hidden="true" />
              )}
              <span>{copyState === "copied" ? t("copied") : copyState === "failed" ? t("copyFailed") : t("copyButton")}</span>
            </button>
            <span className="sr-only" aria-live="polite">
              {copyState === "failed" ? t("copyFailed") : ""}
            </span>
          </div>

          <UiTabsPanel value="args" className="focus:outline-none">
            <pre className="max-h-48 overflow-auto px-3.5 py-2.5 font-mono text-[11.5px] leading-[1.6] text-foreground">
              <code>{argsText ? highlightJson(argsText) : t("emptyPayload")}</code>
            </pre>
          </UiTabsPanel>

          <UiTabsPanel value="result" className="focus:outline-none">
            {status === "error" && error ? (
              <div className="border-l-2 border-destructive bg-destructive/5 px-3.5 py-2.5 font-mono text-[11.5px] leading-relaxed text-destructive">
                {error}
              </div>
            ) : (
              <pre className="max-h-48 overflow-auto px-3.5 py-2.5 font-mono text-[11.5px] leading-[1.6] text-foreground">
                <code>{resultText ? highlightJson(resultText) : t("emptyPayload")}</code>
              </pre>
            )}
          </UiTabsPanel>
        </UiTabs>
      </UiCollapsiblePanel>
    </UiCollapsible>
  );
}
