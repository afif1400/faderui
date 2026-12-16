"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts, usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { Check, ChevronDown, Copy, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for CodeBlock. */
export const codeBlockMessages = {
  filesLabel: "Files",
  codeLabel: "{name} code",
  copy: "Copy code",
  copied: "Copied to clipboard",
  copyFailed: "Could not copy the code",
  expand: "Show all {count} lines",
  collapse: "Show less",
};

/** One file shown by `CodeBlock`. */
export type CodeBlockFile = {
  /** File name shown in the header, or a language name when there is no file; unique within the block. */
  name: string;
  /** Plain source text: what is shown without `highlighted`, what is copied, and what an agent reads. */
  code: string;
  /** Language of the code, such as "tsx"; reported to an agent and used by `useHighlightedCode`. */
  language?: string;
  /** The same code already highlighted, as inline content with one line break per line. */
  highlighted?: ReactNode;
  /** Line numbers to mark, counted from 1. */
  highlightLines?: number[];
};

type CodeBlockReason = "item-press" | "trigger-press" | "imperative";

type CodeBlockPrimitiveOptions = {
  files: CodeBlockFile[];
  value?: string;
  defaultValue?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  collapsedLines: number;
  resetMs: number;
  onValueChange?: (value: string, details: ChangeDetails<CodeBlockReason>) => void;
  onExpandedChange?: (expanded: boolean, details: ChangeDetails<CodeBlockReason>) => void;
  onCopy?: (code: string, name: string) => void;
};

/** Longest stretch of code in the agent snapshot, the cap UI SDK puts on an open dialog's text. */
const AGENT_CODE_MAX = 1500;

function linesOf(code: string) {
  return code.replace(/\n$/, "").split("\n").length;
}

/** What the block says about the file it shows. */
function describeFile(files: CodeBlockFile[], value: string | undefined, collapsedLines: number) {
  const file = files.find((entry) => entry.name === value) ?? files[0];
  const code = file?.code ?? "";
  const lines = linesOf(code);
  return {
    value: file?.name ?? "",
    language: file?.language ?? "",
    lines,
    code: code.length > AGENT_CODE_MAX ? `${code.slice(0, AGENT_CODE_MAX)}…` : code,
    collapsible: collapsedLines > 0 && lines > collapsedLines,
  };
}

const codeBlockPrimitive = definePrimitive({
  name: "code-block",
  options: {
    files: "value",
    value: "string",
    defaultValue: "string",
    expanded: "boolean",
    defaultExpanded: "boolean",
    collapsedLines: "number",
    resetMs: "number",
    onValueChange: "callback",
    onExpandedChange: "callback",
    onCopy: "callback",
  },
  controlled: ["value", "expanded", "language", "lines", "code", "copied"],
  state: (options: CodeBlockPrimitiveOptions) => ({
    ...describeFile(options.files, options.value ?? options.defaultValue, options.collapsedLines),
    expanded: options.expanded ?? options.defaultExpanded ?? false,
    copied: false,
    copyFailed: false,
    pending: false,
  }),
  sync: (options: CodeBlockPrimitiveOptions) => ({
    ...(options.expanded !== undefined ? { expanded: options.expanded } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;
    context.onDestroy(() => {
      destroyed = true;
      clearTimeout(timer);
    });

    // Everything the snapshot says about the code follows the file on show, so
    // one function sets it all, after a switch and after new props.
    const show = (value: string) => {
      const { files, collapsedLines } = context.options();
      const next = describeFile(files, value, collapsedLines);
      const now = context.store.get();
      const sameCode = next.value === now.value && next.code === now.code && next.lines === now.lines;
      context.store.set(sameCode ? next : { ...next, copied: false, copyFailed: false });
    };
    context.onOptions((options) => show(options.value ?? context.store.get().value));

    const setExpanded = (expanded: boolean, reason: CodeBlockReason, event?: Event) =>
      change("expanded", expanded, { reason, event });

    return {
      files: () => context.options().files.map(({ name }) => ({ value: name, label: name })),
      /** Shows another file, by its name. */
      setValue: (value: string, event?: Event) => {
        const names = context.options().files.map((file) => file.name);
        if (!names.includes(value)) {
          throw new Error(`No file "${value}". Files: ${names.join(", ")}.`);
        }
        const accepted = change("value", value, { reason: event ? "item-press" : "imperative", event });
        if (accepted && context.options().value === undefined) show(value);
        return accepted;
      },
      /** Writes the shown file's code to the clipboard. */
      copy: async () => {
        const { files, resetMs, onCopy } = context.options();
        const file = files.find((entry) => entry.name === context.store.get().value);
        if (!file) throw new Error("Code block has no file to copy.");
        context.store.set({ pending: true });
        clearTimeout(timer);
        let failed = false;
        try {
          if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
          await navigator.clipboard.writeText(file.code);
        } catch {
          failed = true;
        }
        if (destroyed) return;
        context.store.set({ pending: false, copied: !failed, copyFailed: failed });
        if (resetMs > 0) {
          timer = setTimeout(() => context.store.set({ copied: false, copyFailed: false }), resetMs);
        }
        if (failed) throw new Error("The browser did not allow a write to the clipboard.");
        onCopy?.(file.code, file.name);
      },
      /** Shows every line of a long file. */
      expand: (event?: Event) => {
        if (!context.store.get().collapsible) throw new Error("Code block already shows every line.");
        return setExpanded(true, event ? "trigger-press" : "imperative", event);
      },
      /** Folds a long file back to its first lines. */
      collapse: (event?: Event) => {
        if (!context.store.get().collapsible) throw new Error("Code block is too short to fold.");
        return setExpanded(false, event ? "trigger-press" : "imperative", event);
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        value: state.value,
        expanded: state.expanded,
        copied: state.copied,
        copyFailed: state.copyFailed,
        lines: state.lines,
        collapsible: state.collapsible,
      }),
      attrs: (state) => ({
        "data-expanded": state.expanded ? "" : undefined,
        "data-copied": state.copied ? "" : undefined,
      }),
    }),
    copy: slot({
      attrs: () => ({ type: "button" }),
      // A refused clipboard shows in the icon and is announced; the rejection
      // itself is for an agent's step.
      press: ({ api }) => {
        api.copy().catch(() => {});
      },
    }),
    toggle: slot({
      attrs: (state, part) => ({
        type: "button",
        "aria-expanded": String(state.expanded),
        "aria-controls": `${part.id}-code`,
      }),
      press: ({ api, store }, event) => {
        if (store.get().expanded) api.collapse(event);
        else api.expand(event);
      },
    }),
    code: slot({
      attrs: (_state, part) => ({ id: `${part.id}-code` }),
    }),
  }),
  agent: {
    actions: ["setValue", "copy", "expand", "collapse"],
    items: (api) => api.files(),
    closed: true,
  },
});

const {
  Copy: CopyPart,
  Toggle: TogglePart,
  Code: CodePart,
} = createParts(codeBlockPrimitive, {
  root: "figure",
  copy: "button",
  toggle: "button",
  code: "div",
});

/** Height of one line. Fixed, so line numbers, marks and the fold need no measuring. */
const LINE_REM = 1.375;
/** Padding above and below the code. */
const PAD_REM = 0.75;

type LineRange = { start: number; count: number };

/** Neighbouring marked lines become one band. */
function bandsOf(lines: number[] | undefined, total: number): LineRange[] {
  const bands: LineRange[] = [];
  for (const line of [...new Set(lines)].sort((a, b) => a - b)) {
    if (line < 1 || line > total) continue;
    const last = bands.at(-1);
    if (last && last.start + last.count === line) last.count += 1;
    else bands.push({ start: line, count: 1 });
  }
  return bands;
}

function CodeLines({ file, label, lineNumbers }: { file: CodeBlockFile; label: string; lineNumbers: boolean }) {
  const { reduced, layout } = useMotionPresets();
  const total = linesOf(file.code);
  const bands = bandsOf(file.highlightLines, total);
  const marked = new Set(file.highlightLines);

  return (
    // Focusable, so the arrow keys can scroll a long line into view.
    // biome-ignore lint/a11y/useSemanticElements: a fieldset groups form fields, this groups lines of code
    <div
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard
      tabIndex={0}
      role="group"
      aria-label={label}
      className="h-full overflow-x-auto overflow-y-hidden font-mono text-[13px] text-foreground [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      <div className="relative flex w-max min-w-full" style={{ lineHeight: `${LINE_REM}rem`, paddingBlock: `${PAD_REM}rem` }}>
        {/* Marks move and grow with transforms only, so a step through the code glides from line to line. */}
        <AnimatePresence initial={false}>
          {bands.map((band, index) => {
            const place = { y: `${(band.start - 1) * LINE_REM}rem`, scaleY: band.count };
            return (
              <motion.span
                // biome-ignore lint/suspicious/noArrayIndexKey: the nth mark is the same mark after it moves
                key={index}
                aria-hidden="true"
                initial={{ opacity: 0, ...place }}
                animate={{ opacity: 1, ...place }}
                exit={{ opacity: 0 }}
                transition={reduced ? { ...layout, y: { duration: 0 }, scaleY: { duration: 0 } } : layout}
                className="pointer-events-none absolute inset-x-0 origin-top border-l-2 border-sky bg-sky/10"
                style={{ top: `${PAD_REM}rem`, height: `${LINE_REM}rem` }}
              />
            );
          })}
        </AnimatePresence>
        {lineNumbers ? (
          <span aria-hidden="true" className="relative shrink-0 select-none pl-4 text-right tabular-nums">
            {Array.from({ length: total }, (_, index) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a line number is its position
                key={index}
                className={cn(
                  "block transition-colors duration-200",
                  marked.has(index + 1) ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {index + 1}
              </span>
            ))}
          </span>
        ) : null}
        <pre className="relative m-0 flex-1 px-4 font-[inherit]">
          <code className="font-[inherit]">{file.highlighted ?? file.code.replace(/\n$/, "")}</code>
        </pre>
      </div>
    </div>
  );
}

function CopyIcon({ state }: { state: "idle" | "copied" | "failed" }) {
  const { reduced, swap } = useMotionPresets();
  const away = reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, filter: "blur(3px)" };
  const Icon = state === "copied" ? Check : state === "failed" ? X : Copy;
  return (
    <span aria-hidden="true" className="relative inline-flex size-4 items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state}
          initial={away}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={away}
          transition={swap}
          className={cn("inline-flex", state === "copied" && "text-success", state === "failed" && "text-destructive")}
        >
          <Icon className="size-4" />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export type CodeBlockProps = Omit<ComponentProps<"figure">, "children" | "defaultValue" | "onCopy"> & {
  /** Files to show; more than one puts their names in tabs. They show as plain text: pass them through `useHighlightedCode(files)` first to color them by `language` with Shiki. */
  files: CodeBlockFile[];
  /** Name of the file on show, when the app controls it. */
  value?: string;
  /** Name of the file shown first. Default: the first file */
  defaultValue?: string;
  /** Callback fired with the file name asked for and its change details. */
  onValueChange?: (value: string, details: ChangeDetails<CodeBlockReason>) => void;
  /** Whether a long file shows every line, when the app controls it. */
  expanded?: boolean;
  /** Whether a long file starts with every line shown. Default: false */
  defaultExpanded?: boolean;
  /** Callback fired when a long file is unfolded or folded, with its change details. */
  onExpandedChange?: (expanded: boolean, details: ChangeDetails<CodeBlockReason>) => void;
  /** Lines shown before a longer file folds; 0 never folds. Default: 12 */
  collapsedLines?: number;
  /** Show line numbers beside the code. Default: false */
  lineNumbers?: boolean;
  /** Milliseconds before the copied checkmark turns back into the copy icon; 0 keeps it. Default: 1600 */
  resetMs?: number;
  /** Callback fired with the copied code and its file name. */
  onCopy?: (code: string, name: string) => void;
  /** Play a confirm chime on copy, and a tick on unfolding, folding and switching file. Default: false */
  sound?: boolean;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof codeBlockMessages>;
};

/**
 * Code with a file header, tabs for several files, copy, line numbers, marked
 * lines that glide, and a fold for long files. It shows plain text by itself:
 * color the files with `useHighlightedCode`, which loads Shiki only when used, or
 * pass highlighted content of your own. An agent can read the code, switch file,
 * copy and unfold.
 */
export function CodeBlock({
  files,
  value,
  defaultValue,
  onValueChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  collapsedLines = 12,
  lineNumbers = false,
  resetMs = 1600,
  onCopy,
  sound = false,
  labels,
  className,
  ...props
}: CodeBlockProps) {
  const t = useMessages("code-block", codeBlockMessages, labels);
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });

  const handle = usePrimitive(codeBlockPrimitive, {
    files,
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    expanded,
    defaultExpanded: expanded === undefined ? defaultExpanded : undefined,
    collapsedLines,
    resetMs,
    onValueChange,
    onExpandedChange: (next, details) => {
      onExpandedChange?.(next, details);
      if (!details.canceled) playTick({ pitch: next ? 1.08 : 0.92 });
    },
    onCopy: (code, name) => {
      playConfirm();
      onCopy?.(code, name);
    },
  });

  const foldable = collapsedLines > 0 && files.some((file) => linesOf(file.code) > collapsedLines);

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      "aria-label": props["aria-label"] ?? files.map((file) => file.name).join(", "),
      className: cn("m-0 w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card", className),
      children: (state) => {
        const folded = state.collapsible && !state.expanded;
        const rows = folded ? collapsedLines : state.lines;
        const tabbed = files.length > 1;
        const copyState = state.copied ? "copied" : state.copyFailed ? "failed" : "idle";

        const header = (
          <div className="flex h-11 items-center gap-2 border-b border-border pr-1.5">
            {tabbed ? (
              <div className="h-full min-w-0 flex-1 overflow-x-auto overflow-y-hidden pl-1.5 scrollbar-hide">
                <TabsList aria-label={t("filesLabel")} showIndicator={false} className="h-full border-b-0">
                  {files.map((file) => (
                    <TabsTab
                      key={file.name}
                      value={file.name}
                      className="h-full px-2.5 font-mono text-xs focus-visible:-outline-offset-4"
                    >
                      {file.name}
                    </TabsTab>
                  ))}
                  <TabsIndicator className="bottom-0" />
                </TabsList>
              </div>
            ) : (
              <span className="min-w-0 flex-1 truncate pl-4 font-mono text-xs font-medium text-foreground">
                {files[0]?.name}
              </span>
            )}
            <CopyPart
              aria-label={t("copy")}
              className={cn(
                "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <CopyIcon state={copyState} />
            </CopyPart>
            <span className="sr-only" aria-live="polite">
              {copyState === "copied" ? t("copied") : copyState === "failed" ? t("copyFailed") : ""}
            </span>
          </div>
        );

        const body = (
          <>
            <CodePart
              className="relative overflow-hidden transition-[height] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)] motion-reduce:transition-none"
              // Lines have one fixed height, so the box glides between a folded
              // file, an open one and the next tab's without a measurement.
              style={{ height: `${rows * LINE_REM + PAD_REM * 2}rem` }}
            >
              {tabbed ? (
                files.map((file) => (
                  <TabsPanel key={file.name} value={file.name} className="absolute inset-0 rounded-none">
                    <CodeLines file={file} label={t("codeLabel", { name: file.name })} lineNumbers={lineNumbers} />
                  </TabsPanel>
                ))
              ) : files[0] ? (
                <CodeLines file={files[0]} label={t("codeLabel", { name: files[0].name })} lineNumbers={lineNumbers} />
              ) : null}
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent transition-opacity duration-200",
                  folded ? "opacity-100" : "opacity-0",
                )}
              />
            </CodePart>
            {foldable ? (
              <div
                inert={!state.collapsible}
                className={cn(
                  "flex justify-center overflow-hidden transition-[height,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)] motion-reduce:transition-none",
                  state.collapsible ? "h-11 opacity-100" : "h-0 opacity-0",
                )}
              >
                <TogglePart
                  className={cn(
                    "inline-flex h-8 cursor-pointer select-none items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-muted-foreground",
                    "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                    "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  )}
                >
                  {state.expanded ? t("collapse") : t("expand", { count: state.lines })}
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 transition-[rotate] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)] motion-reduce:transition-none",
                      state.expanded && "rotate-180",
                    )}
                  />
                </TogglePart>
              </div>
            ) : null}
          </>
        );

        return tabbed ? (
          <Tabs
            variant="underline"
            sound={sound}
            value={state.value}
            onValueChange={(next, details) => {
              // The block decides: a refusal from the app reaches the tabs too.
              if (next !== null && !handle.api.setValue(next, details.event)) details.cancel();
            }}
            className="flex flex-col gap-0"
          >
            {header}
            {body}
          </Tabs>
        ) : (
          <>
            {header}
            {body}
          </>
        );
      },
    },
    "figure",
  );
}
