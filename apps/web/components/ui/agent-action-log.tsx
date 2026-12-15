"use client";

import { definePrimitive } from "@ui-sdk/core";
import type { createAgent } from "@ui-sdk/react/agent";
import {
  createHistory,
  describeEntry,
  type HistoryEntry,
  type HistoryOptions,
} from "@ui-sdk/react/history";
import { withSource } from "@ui-sdk/react/observe";
import { createParts } from "@ui-sdk/react/primitive";
import { AppWindow, Bot, Redo2, TriangleAlert, Undo2, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@/components/ui/button";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@/components/ui/scroll-area";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for `AgentActionLog`. */
export const agentActionLogMessages = {
  heading: "Activity",
  sentence: "{who} set {label} to {value}",
  agent: "Agent",
  person: "You",
  app: "The app",
  privateValue: "a private value",
  undone: "Undone",
  steppedBack: "Stepped back",
  stepBack: "Step back",
  stepForward: "Step forward",
  undoAgent: "Undo the agent's changes",
  latest: "Jump to latest",
  empty: "Nothing has changed yet",
  position: "{position} of {total} changes applied.",
  agentUndone: "The agent's changes are undone.",
  notPutBack: "Could not put back: {labels}",
  dismiss: "Dismiss",
};

type Agent = ReturnType<typeof createAgent>;

/** The recorder `createHistory` returns: its entries, its position, and the calls that put values back. */
export type AgentHistory = ReturnType<typeof createHistory>;

/** Who made a change: the agent, the person at the page, or the app's own code. */
export type AgentActionLogActor = "agent" | "person" | "app";

/**
 * Records the page's changes for `AgentActionLog` while the component is mounted.
 * Pass the bridge, or a function that returns it when it is made in the browser
 * on first use. The options are `createHistory`'s and are read once.
 */
export function useAgentHistory(agent: Agent | (() => Agent), options?: HistoryOptions) {
  const [history, setHistory] = useState<AgentHistory | null>(null);
  const first = useRef({ agent, options });
  useEffect(() => {
    const { agent: source, options: given } = first.current;
    const recorder = createHistory(typeof source === "function" ? source() : source, given);
    setHistory(recorder);
    return () => recorder.destroy();
  }, []);
  return history;
}

const NO_ENTRIES: readonly HistoryEntry[] = [];

function actorOf(entry: HistoryEntry): AgentActionLogActor {
  if (entry.source === "agent") return "agent";
  return entry.source === "programmatic" ? "app" : "person";
}

/** How `describeEntry` writes the entry's value, taken from its sentence so the two always agree. */
function valueText(entry: HistoryEntry) {
  const mark = "\u0000";
  const [, value] = describeEntry({ ...entry, label: mark }).split(`${mark} to `);
  return value ?? String(entry.value);
}

type LogPrimitiveOptions = {
  changes: number;
  applied: number;
  agentChanges: number;
  onUndoAgent?: () => void;
};

const agentActionLogPrimitive = definePrimitive({
  name: "agent-action-log",
  options: {
    changes: "number",
    applied: "number",
    agentChanges: "number",
    onUndoAgent: "action",
  },
  // Counts only. The log also hears controls inside `data-agent-hidden`, so a
  // sentence here would tell the agent what those hold.
  controlled: ["changes", "applied", "agentChanges"],
  state: ({ changes, applied, agentChanges }: LogPrimitiveOptions) => ({
    changes,
    applied,
    agentChanges,
  }),
  sync: ({ changes, applied, agentChanges }: LogPrimitiveOptions) => ({
    changes,
    applied,
    agentChanges,
  }),
  api: (context) => ({
    /**
     * Reverts what the agent did. Restoring runs through the same queue as
     * `act`, so it starts once this call ends. It is not reported as
     * `pending`: the call would wait for work that is waiting for the call.
     */
    undoAgentChanges: () => {
      const { agentChanges, onUndoAgent } = context.options();
      if (!agentChanges) return "The agent has no changes to undo.";
      onUndoAgent?.();
      return "The agent's changes go back when this call ends.";
    },
  }),
  slots: (slot) => ({ root: slot({}) }),
  // Stepping stays with the person: it moves their changes too, and the
  // history does not record its own restoring, so an agent could rewrite the
  // page without a row in the log.
  agent: { actions: ["undoAgentChanges"] },
});

const { Root: LogRoot } = createParts(agentActionLogPrimitive, { root: "section" });

const ACTOR_ICONS = { agent: Bot, person: User, app: AppWindow };

export type AgentActionLogProps = Omit<ComponentProps<"section">, "children"> & {
  /** Recorder to show, from `useAgentHistory` or your own `createHistory`; null shows the empty log. */
  history: AgentHistory | null;
  /** Content shown before the first change instead of the default line. */
  emptyState?: ReactNode;
  /** Play the click sound when a person steps or undoes. Default: false */
  sound?: boolean;
  /** Callback fired after a step or an undo with the changes it could not put back. */
  onRestore?: (notPutBack: { ref: string; key: string; value: unknown }[]) => void;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof agentActionLogMessages>;
};

/**
 * Live list of what changed on the page and who changed it, read from UI SDK's
 * `createHistory`. A person can step back and forward or undo only the agent's
 * changes, and is told which values could not go back.
 */
export function AgentActionLog({
  history,
  emptyState,
  sound = false,
  onRestore,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: AgentActionLogProps) {
  const t = useMessages("agent-action-log", agentActionLogMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const headingId = useId();
  const [restoring, setRestoring] = useState(0);
  const [outcome, setOutcome] = useState<{
    text: string;
    failed: string[];
    entries: readonly HistoryEntry[];
  } | null>(null);

  const subscribe = useCallback(
    (listener: () => void) => {
      const stop = history?.subscribe(listener);
      return () => {
        stop?.();
      };
    },
    [history],
  );
  const entries = useSyncExternalStore(
    subscribe,
    () => history?.entries() ?? NO_ENTRIES,
    () => NO_ENTRIES,
  );
  const position = useSyncExternalStore(
    subscribe,
    () => history?.position() ?? 0,
    () => 0,
  );

  const applied = entries.slice(0, position).filter((entry) => !entry.reverted);
  const agentChanges = applied.filter((entry) => entry.source === "agent").length;
  const canStepForward = entries.slice(position).some((entry) => !entry.reverted);

  const sentenceOf = (entry: HistoryEntry) =>
    t("sentence", {
      who: t(actorOf(entry)),
      label: entry.label,
      value: entry.redacted ? t("privateValue") : valueText(entry),
    });

  const restore = async (run: (recorder: AgentHistory) => ReturnType<AgentHistory["seek"]>, done: () => string) => {
    if (!history) return;
    setOutcome(null);
    setRestoring((count) => count + 1);
    try {
      const failed = await run(history);
      const now = history.entries();
      const names = failed.map(
        ({ ref }) => now.findLast((entry) => entry.ref === ref)?.label ?? ref,
      );
      const unique = [...new Set(names)];
      setOutcome({
        text: unique.length ? t("notPutBack", { labels: unique.join(", ") }) : done(),
        failed: unique,
        entries: now,
      });
      onRestore?.(failed);
    } finally {
      setRestoring((count) => count - 1);
    }
  };

  const undoAgent = () =>
    restore(
      (recorder) => recorder.undoSource("agent"),
      () => t("agentUndone"),
    );

  // One press always moves something: entries `undoSource` already reverted
  // hold no change of their own, so a step passes over them.
  const step = (direction: 1 | -1) =>
    restore(
      (recorder) => {
        const all = recorder.entries();
        const skipped = (at: number) =>
          direction < 0 ? at > 0 && all[at]?.reverted : at < all.length && all[at - 1]?.reverted;
        let to = recorder.position() + direction;
        while (skipped(to)) to += direction;
        return recorder.seek(to);
      },
      () =>
        t("position", {
          position: history?.position() ?? 0,
          total: history?.entries().length ?? 0,
        }),
    );

  // Read out: the result of the person's own press, then whatever the agent
  // does next. A person's own changes are announced by the controls they used.
  const last = entries.at(-1);
  const spoken =
    outcome?.entries === entries
      ? outcome.text
      : last?.source === "agent" && !last.reverted && position === entries.length
        ? sentenceOf(last)
        : "";

  return (
    <LogRoot
      {...props}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : headingId}
      aria-busy={restoring > 0 || undefined}
      changes={entries.length}
      applied={position}
      agentChanges={agentChanges}
      onUndoAgent={() => void undoAgent()}
      className={cn(
        "flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xs",
        className,
      )}
    >
      <output className="sr-only">{spoken}</output>

      <div className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 border-b border-border/75 py-2 pr-2 pl-4">
        <span id={headingId} className="text-sm font-semibold tracking-tight">
          {t("heading")}
        </span>
        {/* The agent has its own action on the log; these belong to the person. */}
        <div data-agent-hidden="" className="ml-auto flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            sound={sound}
            aria-label={t("stepBack")}
            disabled={applied.length === 0}
            focusableWhenDisabled
            onClick={(_event, { source }) => withSource(source, () => void step(-1))}
            className="size-8"
          >
            <Undo2 aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            sound={sound}
            aria-label={t("stepForward")}
            disabled={!canStepForward}
            focusableWhenDisabled
            onClick={(_event, { source }) => withSource(source, () => void step(1))}
            className="size-8"
          >
            <Redo2 aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            sound={sound}
            disabled={agentChanges === 0}
            focusableWhenDisabled
            onClick={(_event, { source }) => withSource(source, () => void undoAgent())}
            className="ml-1"
          >
            {t("undoAgent")}
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {outcome?.failed.length ? (
          <motion.div
            key={outcome.text}
            data-agent-hidden=""
            data-slot="agent-action-log-notice"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }}
            transition={swap}
            className="flex items-start gap-2.5 border-b border-border/75 bg-surface-2/60 py-2 pr-2 pl-4 text-sm"
          >
            <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0 text-warning" />
            <p className="min-w-0 flex-1 py-0.5 text-pretty break-words">{outcome.text}</p>
            <button
              type="button"
              aria-label={t("dismiss")}
              onClick={() => setOutcome(null)}
              className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ScrollArea
        data-agent-hidden=""
        fade="vertical"
        stickToEnd
        className="flex min-h-28 flex-1 flex-col"
      >
        {entries.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-muted-foreground">
            {emptyState ?? t("empty")}
          </div>
        ) : null}
        <ScrollAreaViewport
          role="group"
          aria-labelledby={headingId}
          className="h-auto max-h-72 min-h-0 flex-1"
        >
          <ScrollAreaContent>
            <ol className="flex flex-col py-1.5">
              {/* Newest last, so a new row never moves the ones being read. */}
              <AnimatePresence initial={false}>
                {entries.map((entry, index) => {
                  const who = actorOf(entry);
                  const Icon = ACTOR_ICONS[who];
                  const ahead = index >= position;
                  const status = entry.reverted ? t("undone") : ahead ? t("steppedBack") : null;
                  return (
                    <motion.li
                      key={entry.id}
                      data-slot="agent-action-log-row"
                      data-actor={who}
                      data-reverted={entry.reverted ? "" : undefined}
                      data-ahead={ahead ? "" : undefined}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={swap}
                      className="group/row flex items-start gap-3 px-4 py-1.5 text-sm"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,opacity] duration-200",
                          who === "agent"
                            ? "border-transparent bg-fader-accent text-fader-accent-foreground"
                            : "border-border bg-surface-2 text-muted-foreground",
                          status && "opacity-45",
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span
                        className={cn(
                          "line-clamp-3 min-w-0 flex-1 pt-0.5 break-words transition-colors duration-200",
                          status ? "text-muted-foreground" : "text-foreground",
                          entry.reverted && "line-through decoration-border-strong",
                        )}
                      >
                        {sentenceOf(entry)}
                      </span>
                      {status ? (
                        <span className="shrink-0 pt-0.5 text-xs leading-5 text-muted-foreground">
                          {status}
                        </span>
                      ) : null}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ol>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollToEnd labels={{ scrollToEnd: t("latest") }} />
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
    </LogRoot>
  );
}
