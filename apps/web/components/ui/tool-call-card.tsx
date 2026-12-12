"use client";

import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  Tabs as UiTabs,
  TabsList as UiTabsList,
  TabsPanel as UiTabsPanel,
  TabsTab as UiTabsTab,
} from "@ui-sdk/react/tabs";
import { AlertCircle, Check, ChevronDown, Copy, Loader2, Terminal } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `ToolCallCard`. */
export const toolCallCardMessages = {
  pending: "Queued",
  running: "Running",
  success: "Done",
  error: "Error",
  argsTab: "Arguments",
  resultTab: "Result",
  payloadTabsLabel: "Tool payload views",
  copyPayload: "Copy payload JSON",
  copyButton: "Copy",
  copied: "Copied",
  emptyPayload: "No payload recorded.",
};

/** Execution lifecycle status of an AI tool call. */
export type ToolCallStatus = "pending" | "running" | "success" | "error";

export type ToolCallCardProps = Omit<ComponentProps<typeof UiCollapsible>, "children"> & {
  /** Monospace identifier of the invoked tool (e.g., `get_component_docs`). */
  toolName: string;
  /** Optional concise summary shown beside the tool name. */
  summary?: string;
  /** Lifecycle status controlling the status pill and indicator. Default: "success" */
  status?: ToolCallStatus;
  /** Execution duration in milliseconds displayed in the header. */
  durationMs?: number;
  /** Structured arguments object or serialized string shown in the Arguments tab. */
  args?: unknown;
  /** Structured return value or serialized string shown in the Result tab. */
  result?: unknown;
  /** Error message highlighted in the Result tab when `status === "error"`. */
  error?: string;
  /** Initial active payload tab when expanded. Default: "args" */
  defaultTab?: "args" | "result";
  /** Play subtle tactile tick and copy confirmation sounds. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof toolCallCardMessages>;
};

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

    let cls = "text-foreground";
    if (match[2]) {
      // Property key including trailing colon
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
 * Expandable AI tool invocation inspector built on `@ui-sdk/react/collapsible` and
 * `@ui-sdk/react/tabs`. Displays tool name, refined monochrome status badge, latency,
 * and flush syntax-highlighted Arguments / Result JSON tabs with full UI SDK agent control.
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
  className,
  ...props
}: ToolCallCardProps) {
  const t = useMessages("tool-call-card", toolCallCardMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound });
  const playClick = useSound(clickSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });

  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [copied, setCopied] = useState(false);

  const argsText = formatPayload(args);
  const resultText = error ?? formatPayload(result);
  const currentPayload = activeTab === "result" ? resultText : argsText;

  const handleCopy = async () => {
    const text = currentPayload || t("emptyPayload");
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Clipboard may be unavailable in restricted contexts; still give feedback.
    }
    setCopied(true);
    if (sound) playConfirm();
    setTimeout(() => setCopied(false), 1600);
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
      data-slot="tool-call-card"
      data-status={status}
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        "data-[disabled]:opacity-60",
        className,
      )}
    >
      <UiCollapsibleTrigger
        className={cn(
          "group/tool flex w-full cursor-pointer select-none items-center justify-between gap-3 px-3 py-2.5 text-left text-xs",
          "transition-[background-color,color] duration-150 ease-[var(--ease-fader-out)]",
          "hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2/80 text-muted-foreground transition-colors group-hover/tool:text-foreground"
          >
            <Terminal className="size-3.5" />
          </span>
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="truncate font-mono text-[12.5px] font-medium text-foreground">
              {toolName}
            </span>
            {summary ? (
              <span className="hidden truncate text-xs text-ink-3 sm:inline">{summary}</span>
            ) : null}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {durationMs !== undefined ? (
            <span className="font-mono text-[11px] text-ink-3 tabular-nums">
              {Math.round(durationMs)}ms
            </span>
          ) : null}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2/85 px-2 py-0.5 text-[11px] font-medium",
              status === "error" ? "border-destructive/30 bg-destructive/10 text-destructive" : "text-muted-foreground",
              status === "running" && "text-foreground",
            )}
          >
            {status === "running" ? (
              <Loader2
                className="size-2.5 animate-spin text-foreground motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : status === "success" ? (
              <Check className="size-2.5 stroke-[2.5] text-success" aria-hidden="true" />
            ) : status === "error" ? (
              <AlertCircle className="size-2.5 text-destructive" aria-hidden="true" />
            ) : (
              <span className="size-1.5 rounded-full bg-ink-3" aria-hidden="true" />
            )}
            <span>{t(status)}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-ink-3",
              "transition-[rotate,color] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
              "group-hover/tool:text-foreground group-data-[open]/tool:rotate-180 group-data-[open]/tool:text-foreground",
              "motion-reduce:transition-none",
            )}
          />
        </span>
      </UiCollapsibleTrigger>

      <UiCollapsiblePanel
        className={cn(
          "h-(--collapsible-panel-height) overflow-hidden border-t border-border opacity-100",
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
          <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-surface-2/35 px-3">
            <UiTabsList
              aria-label={t("payloadTabsLabel")}
              className="inline-flex items-center gap-1"
            >
              <UiTabsTab
                value="args"
                className={cn(
                  "relative cursor-pointer px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors",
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
                  "relative cursor-pointer px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors",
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
              aria-label={copied ? t("copied") : t("copyPayload")}
              onClick={() => void handleCopy()}
              className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-2 font-mono text-[11px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {copied ? (
                <Check className="size-3 text-success" aria-hidden="true" />
              ) : (
                <Copy className="size-3" aria-hidden="true" />
              )}
              <span>{copied ? t("copied") : t("copyButton")}</span>
            </button>
          </div>

          <UiTabsPanel value="args" className="focus:outline-none">
            <pre className="max-h-56 overflow-auto bg-background/75 px-4 py-3 font-mono text-xs leading-[1.65] text-foreground">
              <code>{argsText ? highlightJson(argsText) : t("emptyPayload")}</code>
            </pre>
          </UiTabsPanel>

          <UiTabsPanel value="result" className="focus:outline-none">
            {status === "error" && error ? (
              <div className="border-l-2 border-destructive bg-destructive/5 px-4 py-3 font-mono text-xs leading-relaxed text-destructive">
                {error}
              </div>
            ) : (
              <pre className="max-h-56 overflow-auto bg-background/75 px-4 py-3 font-mono text-xs leading-[1.65] text-foreground">
                <code>{resultText ? highlightJson(resultText) : t("emptyPayload")}</code>
              </pre>
            )}
          </UiTabsPanel>
        </UiTabs>
      </UiCollapsiblePanel>
    </UiCollapsible>
  );
}
