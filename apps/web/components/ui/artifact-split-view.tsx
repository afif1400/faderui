"use client";

import { Check, Code2, Columns2, Copy, Eye, FileCode2, X } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@/components/ui/resizable";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { cn } from "@/lib/utils";

/** Default English labels for `ArtifactSplitView`. */
export const artifactSplitViewMessages = {
  viewModeLabel: "Artifact view mode",
  versionLabel: "Artifact version",
  split: "Split",
  preview: "Preview",
  code: "Code",
  copy: "Copy",
  copyCode: "Copy source code",
  copied: "Copied",
  failed: "Failed",
  copyFailed: "Copy failed",
  resizeHandle: "Resize code and preview panes",
  codeRegion: "Artifact source code",
  previewRegion: "Artifact live preview",
};

/** View layout mode for `ArtifactSplitView`. */
export type ArtifactViewMode = "split" | "preview" | "code";

/** Single version entry selectable inside `ArtifactSplitView`. */
export type ArtifactVersion = {
  /** Stable unique identifier for this version (e.g., `"v1"`, `"v2"`). */
  id: string;
  /** Short version badge text displayed in the switcher. */
  label: string;
  /** Source code string rendered in the code pane. */
  code: string;
  /** Live React preview rendered in the preview pane. */
  preview: ReactNode;
  /** Optional filename or language tag shown in the header. */
  filename?: string;
};

export type ArtifactSplitViewProps = Omit<ComponentProps<"section">, "children" | "title"> & {
  /** Artifact title displayed in the top workbench bar. It also names the region for screen readers, unless you pass `aria-label`. */
  title: string;
  /** Optional filename badge shown beside the title (overridden by active version filename). */
  filename?: string;
  /** Source code string for single-version artifacts when `versions` is omitted. */
  code?: string;
  /** Live preview node for single-version artifacts when `versions` is omitted. */
  preview?: ReactNode;
  /** Optional version list enabling a built-in version switcher (`v1`, `v2`, …). */
  versions?: ArtifactVersion[];
  /** Controlled active version identifier when using `versions`. */
  versionId?: string;
  /** Initial uncontrolled version identifier. Defaults to the latest version in `versions`. */
  defaultVersionId?: string;
  /** Callback fired when the active version changes. */
  onVersionChange?: (versionId: string) => void;
  /** Controlled layout mode (`"split"`, `"preview"`, or `"code"`). */
  mode?: ArtifactViewMode;
  /** Initial uncontrolled layout mode. Default: "split" */
  defaultMode?: ArtifactViewMode;
  /** Callback fired when the layout mode changes. */
  onModeChange?: (mode: ArtifactViewMode) => void;
  /** Initial split percentages `[code, preview]`, side by side, or one above the other in a narrow frame. Dragging stops at 28 percent for each pane, or at its starting share when that is smaller. Default: [56, 44] */
  defaultLayout?: number[];
  /** Play synthesized tick and confirm audio cues on mode/version switch and copy. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof artifactSplitViewMessages>;
};

/** Narrower than this, in pixels, the preview sits under the code. The same width as the `@max-md` classes below. */
const STACK_BELOW = 448;

/** Smallest share of the frame, in percent, a pane can be dragged to. */
const MIN_PANE_SIZE = 28;

const CODE_TOKEN_RE =
  /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:import|export|from|function|const|let|return|type|interface|true|false|null)\b|<\/?[A-Za-z][A-Za-z0-9]*|\b\d+(?:\.\d+)?\b)/g;

function highlightCodeLine(line: string, lineIndex: number): ReactNode[] {
  if (!line) return [" "];
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;
  CODE_TOKEN_RE.lastIndex = 0;

  let match = CODE_TOKEN_RE.exec(line);
  while (match !== null) {
    const start = match.index;
    const raw = match[0];
    if (start > cursor) {
      nodes.push(line.slice(cursor, start));
    }

    let cls = "text-foreground";
    if (raw.startsWith("//")) {
      cls = "text-ink-3 italic";
    } else if (raw.startsWith('"') || raw.startsWith("'") || raw.startsWith("`")) {
      cls = "text-success";
    } else if (raw.startsWith("<")) {
      cls = "text-sky";
    } else if (/^\d/.test(raw) || raw === "true" || raw === "false" || raw === "null") {
      cls = "text-sky";
    } else {
      cls = "text-muted-foreground";
    }

    nodes.push(
      <span key={`${lineIndex}-${tokenIndex}`} className={cls}>
        {raw}
      </span>,
    );
    cursor = start + raw.length;
    tokenIndex += 1;
    match = CODE_TOKEN_RE.exec(line);
  }

  if (cursor < line.length) {
    nodes.push(line.slice(cursor));
  }
  return nodes;
}

/**
 * Resizable AI artifact workbench composing Fader UI `Resizable` and `SegmentedControl`.
 * Supports split/preview/code view modes, version switching, syntax-tinted source with
 * line numbers, architectural dot-grid preview stage, copyable source, and UI SDK agent control.
 */
export function ArtifactSplitView({
  title,
  filename,
  code = "",
  preview,
  versions,
  versionId,
  defaultVersionId,
  onVersionChange,
  mode,
  defaultMode = "split",
  onModeChange,
  defaultLayout = [56, 44],
  sound = false,
  labels,
  className,
  ref,
  "aria-label": ariaLabel,
  ...props
}: ArtifactSplitViewProps) {
  const t = useMessages("artifact-split-view", artifactSplitViewMessages, labels);
  const playConfirm = useSound(confirmSound, { enabled: sound });

  const [uncontrolledMode, setUncontrolledMode] = useState<ArtifactViewMode>(defaultMode);
  const activeMode = mode ?? uncontrolledMode;

  // Until a version is picked, the starting version follows the latest one as versions arrive.
  const latestVersionId = versions?.[versions.length - 1]?.id ?? "";
  const [startVersionId, setStartVersionId] = useState(defaultVersionId ?? latestVersionId);
  const [pickedVersionId, setPickedVersionId] = useState<string>();
  if (
    versionId === undefined &&
    defaultVersionId === undefined &&
    pickedVersionId === undefined &&
    startVersionId !== latestVersionId
  ) {
    setStartVersionId(latestVersionId);
  }
  const activeVersionId = versionId ?? pickedVersionId ?? startVersionId;
  const activeVersion = versions?.find((v) => v.id === activeVersionId) ?? versions?.[0];

  const resolvedCode = activeVersion ? activeVersion.code : code;
  const resolvedPreview = activeVersion ? activeVersion.preview : preview;
  const resolvedFilename = activeVersion?.filename ?? filename;

  const root = useRef<HTMLElement>(null);
  const [stacked, setStacked] = useState(false);
  useEffect(() => {
    const frame = root.current;
    if (!frame || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setStacked(entry.contentRect.width < STACK_BELOW);
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleModeChange = (next: string | null) => {
    if (!next) return;
    const nextMode = next as ArtifactViewMode;
    if (mode === undefined) setUncontrolledMode(nextMode);
    onModeChange?.(nextMode);
  };

  const handleVersionChange = (next: string | null) => {
    if (!next) return;
    if (versionId === undefined) setPickedVersionId(next);
    onVersionChange?.(next);
  };

  const handleCopy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(resolvedCode);
    } catch {
      // Refused, or missing outside a secure context: nothing was copied, so say that.
      next = "failed";
    }
    setCopyState(next);
    if (sound && next === "copied") playConfirm();
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState("idle"), 1600);
  };

  const [codeMinSize, previewMinSize] = [0, 1].map((pane) =>
    Math.min(MIN_PANE_SIZE, defaultLayout[pane] ?? MIN_PANE_SIZE),
  );

  const codeEntries = resolvedCode.split("\n").map((text, idx) => ({
    lineNo: idx + 1,
    key: `${activeVersionId || "single"}-l${idx + 1}`,
    text,
  }));

  const codePane = (
    // Long code scrolls, and Safari's keyboard only reaches a scroller that is a tab stop.
    <section
      aria-label={t("codeRegion")}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the scrolling code is a tab stop
      tabIndex={0}
      className="h-full overflow-auto bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      <pre className="min-w-max px-3.5 py-3.5 font-mono text-[11.5px] leading-[1.68] text-foreground">
        <code>
          {codeEntries.map((entry) => (
            <span key={entry.key} className="flex">
              <span
                aria-hidden="true"
                className="w-6 shrink-0 select-none pr-3 text-right text-[10.5px] text-ink-3/55 tabular-nums"
              >
                {entry.lineNo}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre">
                {highlightCodeLine(entry.text, entry.lineNo)}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </section>
  );

  const previewPane = (
    <section
      aria-label={t("previewRegion")}
      className="flex h-full items-center justify-center overflow-auto bg-card/85 bg-[radial-gradient(circle,var(--border-strong)_1px,transparent_1px)] bg-[length:16px_16px] p-5"
    >
      {resolvedPreview}
    </section>
  );

  return (
    <section
      {...props}
      ref={mergeRefs(ref, root)}
      aria-label={ariaLabel ?? title}
      data-slot="artifact-split-view"
      data-mode={activeMode}
      className={cn(
        "@container flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/35 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground"
          >
            <FileCode2 className="size-3.5" />
          </span>
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-[12.5px] font-medium text-foreground">{title}</span>
            {resolvedFilename ? (
              <span className="hidden truncate font-mono text-[11px] text-ink-3 sm:inline">
                {resolvedFilename}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {versions && versions.length > 1 ? (
            <SegmentedControl
              // UI SDK holds the picked version, so a new starting version needs a new switcher.
              key={versionId === undefined ? startVersionId : undefined}
              size="sm"
              sound={sound}
              aria-label={t("versionLabel")}
              value={versionId}
              defaultValue={versionId === undefined ? startVersionId : undefined}
              onValueChange={handleVersionChange}
              className="rounded-full p-0.5"
            >
              {versions.map((ver) => (
                <SegmentedControlItem
                  key={ver.id}
                  value={ver.id}
                  className="h-6.5 rounded-full px-2.5 font-mono text-[11px]"
                >
                  {ver.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          ) : null}

          <SegmentedControl
            size="sm"
            sound={sound}
            aria-label={t("viewModeLabel")}
            value={mode}
            defaultValue={mode === undefined ? defaultMode : undefined}
            onValueChange={handleModeChange}
            className="rounded-full p-0.5"
          >
            <SegmentedControlItem value="split" className="h-6.5 gap-1 rounded-full px-2.5 text-[11px]">
              <Columns2 className="size-3" aria-hidden="true" />
              <span>{t("split")}</span>
            </SegmentedControlItem>
            <SegmentedControlItem value="preview" className="h-6.5 gap-1 rounded-full px-2.5 text-[11px]">
              <Eye className="size-3" aria-hidden="true" />
              <span>{t("preview")}</span>
            </SegmentedControlItem>
            <SegmentedControlItem value="code" className="h-6.5 gap-1 rounded-full px-2.5 text-[11px]">
              <Code2 className="size-3" aria-hidden="true" />
              <span>{t("code")}</span>
            </SegmentedControlItem>
          </SegmentedControl>

          <button
            type="button"
            aria-label={copyState === "copied" ? t("copied") : copyState === "failed" ? t("copyFailed") : t("copyCode")}
            onClick={() => void handleCopy()}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring ${CHIP}`}
          >
            {copyState === "copied" ? (
              <Check className="size-3 text-success" aria-hidden="true" />
            ) : copyState === "failed" ? (
              <X className="size-3 text-destructive" aria-hidden="true" />
            ) : (
              <Copy className="size-3" aria-hidden="true" />
            )}
            {/* As wide as "Copied": a longer word can push the header onto a second line. */}
            <span>{copyState === "copied" ? t("copied") : copyState === "failed" ? t("failed") : t("copy")}</span>
          </button>
          <span className="sr-only" aria-live="polite">
            {copyState === "failed" ? t("copyFailed") : ""}
          </span>
        </div>
      </div>

      <div className={cn("h-[21.5rem] min-h-72 w-full", activeMode === "split" && "@max-md:h-[32rem]")}>
        {activeMode === "split" ? (
          <Resizable
            framed={false}
            orientation={stacked ? "vertical" : "horizontal"}
            defaultLayout={defaultLayout}
            labels={{ handle: t("resizeHandle") }}
          >
            <ResizablePanel minSize={codeMinSize}>{codePane}</ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel minSize={previewMinSize}>{previewPane}</ResizablePanel>
          </Resizable>
        ) : activeMode === "code" ? (
          codePane
        ) : (
          previewPane
        )}
      </div>
    </section>
  );
}
