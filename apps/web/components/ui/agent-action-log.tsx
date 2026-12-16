"use client";

import { definePrimitive, dispatch } from "@ui-sdk/core";
import type { AgentAction, createAgent } from "@ui-sdk/react/agent";
import {
  createHistory,
  describeEntry,
  type HistoryEntry,
  type HistoryOptions,
} from "@ui-sdk/react/history";
import { elementOf, withSource } from "@ui-sdk/react/observe";
import { createParts } from "@ui-sdk/react/primitive";
import { AppWindow, Bot, Redo2, TriangleAlert, Undo2, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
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
  pressed: "{who} pressed {label}",
  pressedIn: "{who} pressed “{button}” in {label}",
  asked: "{who} asked for {action} on {label}",
  privateControl: "a private control",
  notUndoable: "Cannot be undone",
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

type AllowContext = {
  /** Aborts when the step stops waiting, because the turn was stopped or nobody answered in time. */
  signal: AbortSignal;
};

type Allow = (step: AgentAction, context: AllowContext) => boolean | Promise<boolean>;

/** Where a step is: waiting for `allow`, let through, turned down, or, for a press, done. */
type StepPhase = "asked" | "allowed" | "refused" | "pressed";

type StepEvent = {
  phase: StepPhase;
  step: AgentAction;
  /** The button the agent pressed, once it has. */
  button?: HTMLElement;
};

/** The `allow` callback `allowWithLog` returns. Give it to the bridge and to `useAgentHistory` as `steps`. */
export type AgentLogAllow = Allow & {
  /** Calls the listener as each step is asked about, answered, and pressed. Returns the unsubscribe function. */
  subscribe: (listener: (event: StepEvent) => void) => () => void;
};

/** Whether UI SDK puts this event down to the agent, read from the details it gives any callback. */
function isByAgent(event: Event) {
  let by = "";
  const onPress = (_value: null, { source }: { source: string }) => {
    by = source;
  };
  dispatch({ options: () => ({ onPress }) }, "onPress", null, { reason: "press", event });
  return by === "agent";
}

/**
 * Wraps the `allow` callback of `createAgent` so `AgentActionLog` sees every step,
 * also a press, which changes no value. It only watches: the rule you pass
 * decides, and gets the step and its signal as they came. Without a rule, it
 * answers as a bridge without `allow` does, so a step on a control marked with
 * `data-agent-confirm` still fails because it needs a person.
 */
export function allowWithLog(allow?: Allow): AgentLogAllow {
  const listeners = new Set<(event: StepEvent) => void>();
  let forget = () => {};

  const tell = (event: StepEvent) => {
    for (const listener of listeners) {
      try {
        listener(event);
      } catch (error) {
        // A broken listener is reported, and never reaches the step's answer.
        queueMicrotask(() => {
          throw error;
        });
      }
    }
  };

  const decide: Allow = (step, context) => {
    if (allow) return allow(step, context);
    if (step.confirm === undefined) return true;
    const what = step.action === "press" ? `press "${step.label ?? step.component}"` : "make this change";
    throw new Error(`Needs a person: "${step.confirm}". Ask them to ${what} themselves.`);
  };

  const watched: Allow = (step, context) => {
    // Steps run one at a time, so a press still expected here never happened.
    forget();
    const { signal } = context;
    const stop = () => {
      signal.removeEventListener("abort", refuse);
      document.removeEventListener("click", onClick, true);
      forget = () => {};
    };
    const refuse = () => {
      stop();
      tell({ phase: "refused", step });
    };
    // A yes is not the press yet: `registerTools` may ask a rule of its own
    // after this one, and the button can be disabled by then. The click is.
    const onClick = (event: MouseEvent) => {
      if (!isByAgent(event)) return;
      stop();
      tell({ phase: "pressed", step, button: event.target instanceof HTMLElement ? event.target : undefined });
    };
    let answered = false;
    const settle = (allowed: boolean) => {
      if (answered || signal.aborted) return;
      answered = true;
      if (!allowed) {
        refuse();
        return;
      }
      if (step.action === "press") document.addEventListener("click", onClick, true);
      tell({ phase: "allowed", step });
    };

    forget = stop;
    signal.addEventListener("abort", refuse, { once: true });
    tell({ phase: "asked", step });
    try {
      const answer = decide(step, context);
      if (typeof answer === "boolean") settle(answer);
      else Promise.resolve(answer).then(settle, () => settle(false));
      return answer;
    } catch (error) {
      settle(false);
      throw error;
    }
  };

  return Object.assign(watched, {
    subscribe: (listener: (event: StepEvent) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  });
}

type Recorder = ReturnType<typeof createHistory>;

/** Something the agent did that changed no recorded value, such as a press. The history cannot undo it. */
export type AgentLogStep = {
  /** Identifies the step in the log. */
  id: string;
  /** The component's ref, as in the agent's snapshot. */
  ref: string;
  /** `press` once the agent's click reached the button, or the name of another action it asked for. */
  action: string;
  /** The component's name, left out for a button in a private region. */
  label?: string;
  /** Text of the button, when it was pressed inside a component such as a menu. */
  button?: string;
  /** The history's entries at that moment, which place the step among them. */
  after: readonly HistoryEntry[];
};

/** The recorder `createHistory` returns: its entries, its position, and the calls that put values back. */
export type AgentHistory = Recorder & {
  /** Presses and other steps that changed no value, oldest first. Only from `useAgentHistory` with `steps`. */
  steps?: () => readonly AgentLogStep[];
};

type AgentHistoryOptions = HistoryOptions & {
  /** The callback from `allowWithLog`, the same one the bridge got. Adds the agent's presses to the log. */
  steps?: AgentLogAllow;
};

/** Actions that change state. The history records the ones worth a row. */
const STATE_ACTION = /^(set[A-Z]|(open|close)$)/;

/** What a row may say about a step. Never a value it carries, nor the text of a button in a private region. */
function wordsFor({ step, button }: StepEvent): Pick<AgentLogStep, "label" | "button"> {
  const { args, component, label = component.replaceAll("-", " ") } = step;
  if (step.action !== "press") return { label };
  if (button?.closest("[data-agent-secret]")) return {};
  // The agent may name a button loosely, so the button's own words count.
  const isInside = typeof args[0] === "string" && !button?.querySelector("[data-agent-secret], [data-agent-hidden]");
  const own = isInside ? (button?.getAttribute("aria-label") ?? button?.textContent ?? "") : "";
  const text = own.replace(/\s+/g, " ").trim();
  return text && text.toLowerCase() !== label.toLowerCase() ? { label, button: text } : { label };
}

/** Adds the steps the history does not record to it, in the order they happened. */
function withSteps(recorder: Recorder, { steps: allow, within }: AgentHistoryOptions): AgentHistory {
  if (!allow) return recorder;
  const listeners = new Set<() => void>();
  let steps: readonly AgentLogStep[] = [];
  let count = 0;
  const update = (next: readonly AgentLogStep[]) => {
    steps = next;
    for (const listener of listeners) listener();
  };
  // An action such as `increment` sets a value, and the history's own row says it better.
  const isRecorded = ({ ref, after }: AgentLogStep) => {
    const entries = recorder.entries();
    const newest = entries.at(-1);
    return entries !== after && newest?.ref === ref && newest.source === "agent";
  };
  const isWithin = (elements: (Element | undefined)[]) => {
    if (!within) return true;
    const area = typeof within === "function" ? within() : within;
    return elements.some((element) => element && area?.contains(element));
  };

  const stopSteps = allow.subscribe((event) => {
    const { phase, step, button } = event;
    const isPress = step.action === "press";
    const isDone = isPress ? phase === "pressed" : phase === "allowed" && !STATE_ACTION.test(step.action);
    // The log has its own way to show what its action undid.
    if (!isDone || step.component === "agent-action-log") return;
    if (!isWithin([button, elementOf(step.ref) as HTMLElement | undefined])) return;
    count += 1;
    const next: AgentLogStep = {
      id: `step-${count}`,
      ref: step.ref,
      action: step.action,
      ...wordsFor(event),
      after: recorder.entries(),
    };
    if (isPress) {
      update([...steps, next]);
      return;
    }
    // The action runs once this answer is back, so look right after that.
    setTimeout(() => {
      if (!isRecorded(next)) update([...steps, next]);
    });
  });

  return {
    ...recorder,
    steps: () => steps,
    subscribe: (listener) => {
      listeners.add(listener);
      const stop = recorder.subscribe(listener);
      return () => {
        listeners.delete(listener);
        return stop();
      };
    },
    clear: () => {
      steps = [];
      recorder.clear();
    },
    destroy: () => {
      stopSteps();
      listeners.clear();
      recorder.destroy();
    },
  };
}

/** Who made a change: the agent, the person at the page, or the app's own code. */
export type AgentActionLogActor = "agent" | "person" | "app";

/**
 * Records the page's changes for `AgentActionLog` while the component is mounted.
 * Pass the bridge, or a function that returns it when it is made in the browser
 * on first use. The options are `createHistory`'s (`within`, `keys`, `coalesce`),
 * plus `steps` for the agent's presses, and are read once.
 */
export function useAgentHistory(agent: Agent | (() => Agent), options?: AgentHistoryOptions) {
  const [history, setHistory] = useState<AgentHistory | null>(null);
  const first = useRef({ agent, options });
  useEffect(() => {
    const { agent: source, options: given } = first.current;
    const { steps, ...recorded } = given ?? {};
    const recorder = withSteps(
      createHistory(typeof source === "function" ? source() : source, recorded),
      { steps, within: recorded.within },
    );
    setHistory(recorder);
    return () => recorder.destroy();
  }, []);
  return history;
}

const NO_ENTRIES: readonly HistoryEntry[] = [];
const NO_STEPS: readonly AgentLogStep[] = [];

type LogRow =
  | { id: string; entry: HistoryEntry; index: number; step?: undefined }
  | { id: string; step: AgentLogStep };

/** Changes and steps in one list, in the order they happened. */
function rowsOf(entries: readonly HistoryEntry[], steps: readonly AgentLogStep[]): LogRow[] {
  const rows: LogRow[] = entries.map((entry, index) => ({ id: entry.id, entry, index }));
  // From the last, so each place still counts entries only. Entries dropped
  // since the step leave the ones before it, and newer ones come after.
  for (const step of steps.toReversed()) {
    const known = new Set(step.after.map((entry) => entry.id));
    const at = entries.findLastIndex((entry) => known.has(entry.id)) + 1;
    rows.splice(at, 0, { id: step.id, step });
  }
  return rows;
}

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
  // Counts only, and only of changes: a press is not one the agent can undo. The log also hears controls inside `data-agent-hidden`, so a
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
  /** Recorder to show, from `useAgentHistory(agent, options)` or your own `createHistory`; null shows the empty log. Options: `steps` takes the callback from `allowWithLog(rule)`, the same one the bridge got in `createAgent({ allow })`, and adds the agent's presses. `within` records one part of the page, `keys` picks the state to record, and `coalesce: false` gives every change a row, where a run of changes to one control otherwise shares one. */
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
 * `createHistory`, with the agent's presses between the changes. A person can step back and forward or undo only the agent's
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
    steps: readonly AgentLogStep[];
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
  const steps = useSyncExternalStore(
    subscribe,
    () => history?.steps?.() ?? NO_STEPS,
    () => NO_STEPS,
  );
  const rows = useMemo(() => rowsOf(entries, steps), [entries, steps]);

  const applied = entries.slice(0, position).filter((entry) => !entry.reverted);
  const agentChanges = applied.filter((entry) => entry.source === "agent").length;
  const canStepForward = entries.slice(position).some((entry) => !entry.reverted);

  const sentenceOf = (entry: HistoryEntry) =>
    t("sentence", {
      who: t(actorOf(entry)),
      label: entry.label,
      value: entry.redacted ? t("privateValue") : valueText(entry),
    });

  const stepSentenceOf = ({ action, label = t("privateControl"), button }: AgentLogStep) => {
    const who = t("agent");
    if (action === "press") return button ? t("pressedIn", { who, button, label }) : t("pressed", { who, label });
    const words = action.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
    return t("asked", { who, action: words, label });
  };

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
        steps: history.steps?.() ?? NO_STEPS,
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
  const lastStep = rows.at(-1)?.step;
  const spoken =
    outcome?.entries === entries && outcome.steps === steps
      ? outcome.text
      : lastStep
        ? // Not read again each time the person steps or undoes under it.
          restoring > 0
          ? ""
          : stepSentenceOf(lastStep)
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
        {rows.length === 0 ? (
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
                {rows.map((row) => {
                  const entry = row.step ? undefined : row.entry;
                  const who = entry ? actorOf(entry) : "agent";
                  const Icon = ACTOR_ICONS[who];
                  // A step stays as it is: no stepping or undoing reaches it.
                  const ahead = !row.step && row.index >= position;
                  const status = entry?.reverted ? t("undone") : ahead ? t("steppedBack") : null;
                  return (
                    <motion.li
                      key={row.id}
                      data-slot="agent-action-log-row"
                      data-actor={who}
                      data-step={row.step ? "" : undefined}
                      data-reverted={entry?.reverted ? "" : undefined}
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
                          entry?.reverted && "line-through decoration-border-strong",
                        )}
                      >
                        {row.step ? stepSentenceOf(row.step) : sentenceOf(row.entry)}
                      </span>
                      {row.step ? (
                        <span
                          title={t("notUndoable")}
                          className="relative mt-1 flex size-4 shrink-0 items-center justify-center text-muted-foreground"
                        >
                          <Undo2 aria-hidden="true" className="size-4" />
                          {/* Struck through, over a gap in the row's own color. */}
                          <span
                            aria-hidden="true"
                            className="absolute h-[1.5px] w-5 -rotate-45 rounded-full bg-current ring-1 ring-card"
                          />
                          <span className="sr-only">{t("notUndoable")}</span>
                        </span>
                      ) : null}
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
