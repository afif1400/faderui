"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, ChevronDown, Minus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useEffect, useMemo, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for TaskPlan. */
export const taskPlanMessages = {
  title: "Plan",
  progress: "{done} of {total}",
  progressLabel: "{done} of {total} steps finished",
  pending: "Pending",
  inProgress: "In progress",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
  hideFinished: "Hide finished",
  showFinished: "Show {count} finished",
  empty: "No steps yet",
  changed: "{title}: {status}",
};

/** Where a step stands. */
export type TaskPlanStatus = "pending" | "in-progress" | "done" | "failed" | "skipped";

/** One step of the plan, with any steps of its own. */
export type TaskPlanStep = {
  /** Identifies the step; unique across the whole plan. */
  id: string;
  /** What the step does, in a few words. */
  title: string;
  /** Where the step stands now. */
  status: TaskPlanStatus;
  /** One more line, such as the file it touches or why it failed. */
  detail?: string;
  /** Steps inside this one. */
  steps?: readonly TaskPlanStep[];
};

/** A step as an agent reads it, in reading order. */
export type TaskPlanEntry = {
  /** The step's id. */
  id: string;
  /** The step's title. */
  title: string;
  /** Where the step stands. */
  status: TaskPlanStatus;
  /** How deep it sits: 0 for a step of the plan itself. */
  depth: number;
};

/** How far the plan has come, counting steps without steps of their own. */
export type TaskPlanProgress = {
  /** Steps done or skipped. */
  done: number;
  /** Steps that failed. */
  failed: number;
  /** All counted steps. */
  total: number;
  /** Done share, from 0 to 100. */
  percent: number;
};

const STATUSES: readonly TaskPlanStatus[] = ["pending", "in-progress", "done", "failed", "skipped"];
const isFinished = (status: TaskPlanStatus) => status === "done" || status === "skipped";

const STATUS_LABEL = {
  pending: "pending",
  "in-progress": "inProgress",
  done: "done",
  failed: "failed",
  skipped: "skipped",
} as const;

function flatten(steps: readonly TaskPlanStep[], depth = 0, out: TaskPlanEntry[] = []) {
  for (const step of steps) {
    out.push({ id: step.id, title: step.title, status: step.status, depth });
    if (step.steps?.length) flatten(step.steps, depth + 1, out);
  }
  return out;
}

function progressOf(steps: readonly TaskPlanStep[]): TaskPlanProgress {
  let done = 0;
  let failed = 0;
  let total = 0;
  const walk = (list: readonly TaskPlanStep[]) => {
    for (const step of list) {
      if (step.steps?.length) {
        walk(step.steps);
        continue;
      }
      total += 1;
      if (isFinished(step.status)) done += 1;
      if (step.status === "failed") failed += 1;
    }
  };
  walk(steps);
  return { done, failed, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

/** A step folds away when it and everything inside it is finished. */
const foldsAway = (step: TaskPlanStep): boolean =>
  isFinished(step.status) && (step.steps ?? []).every(foldsAway);

function countFolded(steps: readonly TaskPlanStep[]): number {
  let count = 0;
  for (const step of steps) {
    if (foldsAway(step)) count += 1;
    else count += countFolded(step.steps ?? []);
  }
  return count;
}

type PlanReason = "trigger-press" | "imperative";

/** How long a status request waits for the app to pass the new steps, in ms. */
const ANSWER_MS = 250;

type PlanOptions = {
  steps?: TaskPlanEntry[];
  progress?: TaskPlanProgress;
  foldable?: number;
  folded?: boolean;
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean, details: ChangeDetails<PlanReason>) => void;
  onStepsChange?: (steps: TaskPlanEntry[], details: ChangeDetails<PlanReason>) => void;
};

const read = (options: PlanOptions) => ({
  steps: options.steps ?? [],
  progress: options.progress ?? { done: 0, failed: 0, total: 0, percent: 0 },
  foldable: options.foldable ?? 0,
});

/**
 * The plan with and without the agent's `setStatus`. The steps belong to the
 * app, so an agent is offered a status change only when the app allows it.
 */
function definePlan(actions: ("fold" | "unfold" | "setStatus")[]) {
  return definePrimitive({
    name: "task-plan",
    options: {
      steps: "value",
      progress: "value",
      foldable: "number",
      folded: "boolean",
      defaultFolded: "boolean",
      onFoldedChange: "callback",
      onStepsChange: "callback",
    },
    controlled: ["steps", "progress", "folded"],
    state: (options: PlanOptions) => ({
      ...read(options),
      pending: false,
      folded: options.folded ?? options.defaultFolded ?? false,
    }),
    sync: (options: PlanOptions) => ({
      ...read(options),
      ...(options.folded !== undefined ? { folded: options.folded } : {}),
    }),
    api: (context) => {
      const change = createChange(context);
      // A status request waits for the app's answer; leaving the page ends the wait.
      let waiting: { timer: ReturnType<typeof setTimeout>; stop: () => void } | undefined;
      context.onDestroy(() => waiting?.stop());
      const setFolded = (folded: boolean, event?: Event) =>
        change("folded", folded, { reason: event ? "trigger-press" : "imperative", event });
      return {
        /** Hides the finished steps behind one line. */
        fold: (event?: Event) => {
          const state = context.store.get();
          if (state.folded) throw new Error("Task plan already hides its finished steps.");
          if (!state.foldable) throw new Error("Task plan has no finished steps to fold.");
          return setFolded(true, event);
        },
        /** Shows the finished steps again. */
        unfold: (event?: Event) => {
          if (!context.store.get().folded) throw new Error("Task plan already shows every step.");
          return setFolded(false, event);
        },
        /** Asks the app to move a step to a new status; the app decides. */
        setStatus: (id: string, status: TaskPlanStatus) => {
          const { steps } = context.store.get();
          const step = steps.find((entry) => entry.id === id || entry.title === id);
          if (!step) {
            throw new Error(`No step "${id}". Steps: ${steps.map((entry) => entry.id).join(", ") || "none"}.`);
          }
          if (!STATUSES.includes(status)) {
            throw new Error(`No status "${String(status)}". Statuses: ${STATUSES.join(", ")}.`);
          }
          if (step.status === status) throw new Error(`Step "${step.id}" is already ${status}.`);
          if (context.store.get().pending) throw new Error("Task plan is still waiting for the app's last answer.");
          const accepted = change(
            "steps",
            steps.map((entry) => (entry.id === step.id ? { ...entry, status } : entry)),
            { reason: "imperative" },
          );
          if (!accepted) throw new Error(`The app refused to move step "${step.id}" to ${status}.`);
          const took = () => context.store.get().steps.find((entry) => entry.id === step.id)?.status === status;
          if (took()) return Promise.resolve();
          // The app answers by passing new steps, which arrive after a render.
          context.store.set({ pending: true });
          return new Promise<void>((resolve, reject) => {
            const started = Date.now();
            const finish = (error?: Error) => {
              if (waiting) clearTimeout(waiting.timer);
              waiting = undefined;
              context.store.set({ pending: false });
              if (error) reject(error);
              else resolve();
            };
            const check = () => {
              if (took()) return finish();
              if (Date.now() - started >= ANSWER_MS) {
                const now = context.store.get().steps.find((entry) => entry.id === step.id);
                return finish(
                  new Error(`The app kept step "${step.id}" ${now ? now.status : "out of the plan"}, not ${status}.`),
                );
              }
              waiting = { timer: setTimeout(check, 16), stop: () => finish(new Error("Task plan left the page.")) };
            };
            waiting = { timer: setTimeout(check, 0), stop: () => finish(new Error("Task plan left the page.")) };
          });
        },
      };
    },
    slots: (slot) => ({
      root: slot({
        role: "group",
        state: (state) => ({ folded: state.folded }),
        attrs: (state) => ({ "data-folded": state.folded ? "" : undefined }),
      }),
      toggle: slot({
        attrs: (state, part) => ({
          type: "button",
          "aria-expanded": String(!state.folded),
          "aria-controls": `${part.id}-list`,
        }),
        press: ({ api, store }, event) => {
          if (store.get().folded) api.unfold(event);
          else api.fold(event);
        },
      }),
      list: slot({
        attrs: (_state, part) => ({ id: `${part.id}-list` }),
      }),
    }),
    agent: { actions },
  });
}

const plain = createParts(definePlan(["fold", "unfold"]), { root: "div", toggle: "button", list: "ol" });
const agentDecides = createParts(definePlan(["fold", "unfold", "setStatus"]), {
  root: "div",
  toggle: "button",
  list: "ol",
});

export type TaskPlanProps = Omit<ComponentProps<"div">, "children"> & {
  /** The plan, in order; the app owns it and passes new steps as they change. */
  steps: readonly TaskPlanStep[];
  /** Heading of the plan; it also names it for screen readers and agents. */
  title?: string;
  /** Whether finished steps are hidden behind one line. Pass it to control folding. */
  folded?: boolean;
  /** Whether finished steps start hidden, when uncontrolled. Default: false */
  defaultFolded?: boolean;
  /** Runs when a person or an agent folds or unfolds; `details.cancel()` keeps it as it is. */
  onFoldedChange?: (folded: boolean, details: ChangeDetails<PlanReason>) => void;
  /** Lets an agent ask for a step's status to change, through `onStepStatusChange`. Default: false */
  allowAgentStatus?: boolean;
  /** Runs when an agent asks to move a step, with `allowAgentStatus`; pass new steps to accept it. */
  onStepStatusChange?: (id: string, status: TaskPlanStatus, details: ChangeDetails<PlanReason>) => void;
  /** Localized label overrides. */
  labels?: Partial<typeof taskPlanMessages>;
};

/**
 * Live to-do list for an agent's plan: pending, running, done, failed and
 * skipped steps with steps inside them, an overall progress figure, and
 * finished steps that fold behind one line. Steps change state with a small
 * swap and new steps slide in; an agent reads every step and can fold them.
 */
export function TaskPlan({
  steps,
  title,
  folded,
  defaultFolded,
  onFoldedChange,
  allowAgentStatus = false,
  onStepStatusChange,
  labels,
  className,
  ...props
}: TaskPlanProps) {
  const t = useMessages("task-plan", taskPlanMessages, labels);
  const parts = allowAgentStatus && onStepStatusChange ? agentDecides : plain;
  const entries = useMemo(() => flatten(steps), [steps]);
  const progress = useMemo(() => progressOf(steps), [steps]);
  const foldable = useMemo(() => countFolded(steps), [steps]);
  const heading = title ?? t("title");
  const announcement = useStatusAnnouncement(entries, t);

  return (
    <parts.Root
      {...props}
      steps={entries}
      progress={progress}
      foldable={foldable}
      folded={folded}
      defaultFolded={folded === undefined ? defaultFolded : undefined}
      onFoldedChange={onFoldedChange}
      onStepsChange={(next: TaskPlanEntry[], details: ChangeDetails<PlanReason>) => {
        const moved = next.find((entry, index) => entry.status !== entries[index]?.status);
        if (moved) onStepStatusChange?.(moved.id, moved.status, details);
      }}
      aria-label={heading}
      className={cn("w-full rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}
    >
      {(state) => (
        <>
          <div className="flex items-center gap-3 px-4 pt-3.5 pb-3">
            <span className="min-w-0 truncate text-sm font-medium">{heading}</span>
            <ProgressBar percent={progress.percent} failed={progress.failed > 0} />
            <span aria-hidden="true" className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
              {t("progress", { done: progress.done, total: progress.total })}
            </span>
            <span className="sr-only">{t("progressLabel", { done: progress.done, total: progress.total })}</span>
          </div>
          {entries.length === 0 ? (
            <p className="border-t border-border px-4 py-5 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <div className="border-t border-border px-2 py-2">
              {foldable > 0 || state.folded ? (
                <parts.Toggle
                  className={cn(
                    "mb-1 flex h-8 w-full cursor-pointer items-center gap-2 rounded-full px-2.5 text-xs text-muted-foreground",
                    "transition-colors duration-150 hover:bg-surface-2 hover:text-foreground",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  )}
                >
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 shrink-0 transition-transform duration-200 ease-[var(--ease-fader-out)] motion-reduce:transition-none",
                      state.folded && "-rotate-90",
                    )}
                  />
                  {state.folded ? t("showFinished", { count: foldable }) : t("hideFinished")}
                </parts.Toggle>
              ) : null}
              <parts.List className="flex flex-col">
                <StepList steps={steps} folded={state.folded} depth={0} t={t} />
              </parts.List>
            </div>
          )}
          <span role="status" className="sr-only">
            {announcement}
          </span>
        </>
      )}
    </parts.Root>
  );
}

type Translate = (key: keyof typeof taskPlanMessages & string, values?: Record<string, string | number>) => string;

/** The latest status change, for screen readers. Steps that arrive or leave are not news. */
function useStatusAnnouncement(entries: TaskPlanEntry[], t: Translate) {
  const previous = useRef(new Map(entries.map((entry) => [entry.id, entry.status])));
  const [message, setMessage] = useState("");
  useEffect(() => {
    const before = previous.current;
    const moved = entries.filter((entry) => before.has(entry.id) && before.get(entry.id) !== entry.status).at(-1);
    previous.current = new Map(entries.map((entry) => [entry.id, entry.status]));
    if (moved) setMessage(t("changed", { title: moved.title, status: t(STATUS_LABEL[moved.status]) }));
  }, [entries, t]);
  return message;
}

function ProgressBar({ percent, failed }: { percent: number; failed: boolean }) {
  const { reduced } = useMotionPresets();
  return (
    <span aria-hidden="true" className="relative ms-auto h-1 w-16 shrink-0 overflow-hidden rounded-full bg-foreground/10 sm:w-24">
      <motion.span
        className={cn("absolute inset-0 origin-left rounded-full", failed ? "bg-foreground/55" : "bg-foreground/80")}
        initial={false}
        animate={{ scaleX: percent / 100 }}
        transition={reduced ? { duration: 0 } : { type: "spring", visualDuration: 0.5, bounce: 0 }}
      />
    </span>
  );
}

function StepList({
  steps,
  folded,
  depth,
  t,
}: {
  steps: readonly TaskPlanStep[];
  folded: boolean;
  depth: number;
  t: Translate;
}) {
  const { reduced, layout } = useMotionPresets();
  const shown = folded ? steps.filter((step) => !foldsAway(step)) : steps;
  return (
    <AnimatePresence initial={false}>
      {shown.map((step) => (
        <motion.li
          key={step.id}
          layout={reduced ? false : "position"}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, scale: 0.98, transition: { duration: 0.14, ease: EASE_OUT } }}
          transition={reduced ? { duration: 0.14 } : { ...layout, opacity: { duration: 0.2, ease: EASE_OUT } }}
          data-status={step.status}
          className="list-none"
        >
          <div className="flex items-start gap-2.5 rounded-xl px-2.5 py-1.5">
            <StatusIcon status={step.status} />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm leading-6 transition-colors duration-200",
                  step.status === "done" && "text-muted-foreground",
                  step.status === "skipped" && "text-muted-foreground line-through decoration-foreground/30",
                  step.status === "in-progress" && "font-medium text-foreground",
                  step.status === "failed" && "text-foreground",
                )}
              >
                {step.title}
                <span className="sr-only">, {t(STATUS_LABEL[step.status])}</span>
              </p>
              {step.detail ? (
                <p
                  className={cn(
                    "truncate text-xs text-muted-foreground",
                    step.status === "failed" && "whitespace-normal text-destructive",
                  )}
                >
                  {step.detail}
                </p>
              ) : null}
            </div>
          </div>
          {step.steps?.length ? (
            <ol className="relative ms-[1.4rem] flex flex-col border-s border-border ps-1.5">
              <StepList steps={step.steps} folded={folded} depth={depth + 1} t={t} />
            </ol>
          ) : null}
        </motion.li>
      ))}
    </AnimatePresence>
  );
}

/** Each status has its own shape, so none depends on colour. */
function StatusIcon({ status }: { status: TaskPlanStatus }) {
  const { reduced, swap } = useMotionPresets();
  return (
    <span aria-hidden="true" className="relative mt-1 inline-flex size-4 shrink-0 items-center justify-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={status}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.5, transition: { duration: 0.1 } }}
          transition={reduced ? { duration: 0.12 } : swap}
          className="absolute inset-0 inline-flex items-center justify-center"
        >
          {status === "pending" ? <span className="size-3.5 rounded-full border-[1.5px] border-foreground/35" /> : null}
          {status === "in-progress" ? (
            <span className="relative size-3.5">
              <span className="absolute inset-0 rounded-full border-[1.5px] border-foreground/20" />
              <span className="absolute inset-0 animate-spin rounded-full border-[1.5px] border-transparent border-t-foreground [animation-duration:900ms] motion-reduce:animate-none" />
            </span>
          ) : null}
          {status === "done" ? (
            <span className="inline-flex size-4 items-center justify-center rounded-full bg-foreground text-background">
              <DrawnCheck />
            </span>
          ) : null}
          {status === "failed" ? (
            <span className="inline-flex size-4 items-center justify-center rounded-full bg-destructive text-white">
              <X className="size-2.5" strokeWidth={3.5} />
            </span>
          ) : null}
          {status === "skipped" ? (
            <span className="inline-flex size-3.5 items-center justify-center rounded-full border-[1.5px] border-dashed border-foreground/40 text-foreground/50">
              <Minus className="size-2" strokeWidth={3.5} />
            </span>
          ) : null}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The check draws itself in when a step is done. */
function DrawnCheck() {
  const { reduced } = useMotionPresets();
  if (reduced) return <Check className="size-2.5" strokeWidth={3.5} />;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth={3.5}>
      <motion.path
        d="M20 6 9 17l-5-5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.28, ease: EASE_OUT, delay: 0.06 }}
      />
    </svg>
  );
}
