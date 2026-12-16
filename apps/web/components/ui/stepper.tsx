"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { stepDownSound } from "@/lib/sounds/step-down";
import { stepUpSound } from "@/lib/sounds/step-up";
import { cn } from "@/lib/utils";

/** Default English labels for `Stepper`. */
export const stepperMessages = {
  navigationLabel: "Workflow steps",
  stepLabel: "Step",
  of: "of",
  completed: "Completed",
  current: "Current step",
  upcoming: "Upcoming",
};

/** Orientation of the `Stepper` rail and step layout. */
export type StepperOrientation = "horizontal" | "vertical";

/** Visual completion status of a single step in `Stepper`. */
export type StepperStepStatus = "completed" | "current" | "upcoming";

/** Step descriptor rendered inside `Stepper`. */
export type StepperStep = {
  /** Stable unique identifier for the step. */
  id: string;
  /** Concise visible step title. */
  title: string;
  /** Optional supporting description shown beneath the step title. */
  description?: string;
  /** Prevent selecting or activating this step. Default: false */
  disabled?: boolean;
};

type StepperPrimitiveOptions = {
  activeStep: number;
  completedSteps: number[];
  orientation: StepperOrientation;
  stepIds: string[];
  disabledIndices: number[];
  linear: boolean;
  disabled: boolean;
  onStepChange?: (index: number) => void;
  onCompletedChange?: (indices: number[]) => void;
};

/**
 * Linear mode lets you move back freely, forward to the next enabled step,
 * or to any step whose previous step is already completed.
 */
function canReachStep(
  target: number,
  activeStep: number,
  completedSteps: readonly number[],
  disabledIndices: readonly number[],
  linear: boolean,
): boolean {
  if (!linear || target <= activeStep) return true;
  let nextEnabled = activeStep + 1;
  while (disabledIndices.includes(nextEnabled)) nextEnabled += 1;
  return target === nextEnabled || completedSteps.includes(target - 1);
}

/** Moving forward marks every enabled step before the target as completed. */
function fillCompletedBefore(
  target: number,
  completedSteps: readonly number[],
  disabledIndices: readonly number[],
): number[] {
  const merged = new Set(completedSteps);
  for (let index = 0; index < target; index++) {
    if (!disabledIndices.includes(index)) merged.add(index);
  }
  return Array.from(merged).sort((a, b) => a - b);
}

const stepperPrimitive = definePrimitive({
  name: "stepper",
  options: {
    activeStep: "number",
    completedSteps: "value",
    orientation: "string",
    stepIds: "value",
    disabledIndices: "value",
    linear: "boolean",
    disabled: "boolean",
    onStepChange: "callback",
    onCompletedChange: "callback",
  },
  controlled: ["activeStep", "completedSteps", "orientation", "disabled"],
  state: (options: StepperPrimitiveOptions) => ({
    activeStep: options.activeStep,
    completedSteps: options.completedSteps,
    orientation: options.orientation,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: StepperPrimitiveOptions) => ({
    activeStep: options.activeStep,
    completedSteps: options.completedSteps,
    orientation: options.orientation,
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    const resolveIndex = (step: number | string): number => {
      const { stepIds } = context.options();
      if (typeof step === "number") {
        if (!Number.isInteger(step) || step < 0 || step >= stepIds.length) {
          throw new Error(
            `Step index ${String(step)} is out of range (0 to ${Math.max(0, stepIds.length - 1)}).`,
          );
        }
        return step;
      }
      const idx = stepIds.indexOf(step);
      if (idx === -1) {
        throw new Error(`Unknown step "${step}". Available steps: ${stepIds.join(", ")}.`);
      }
      return idx;
    };

    const goTo = (step: number | string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Stepper is disabled.");
      }
      const target = resolveIndex(step);
      if (opts.disabledIndices.includes(target)) {
        throw new Error(`Step ${target + 1} is disabled.`);
      }
      if (
        !canReachStep(
          target,
          opts.activeStep,
          opts.completedSteps,
          opts.disabledIndices,
          opts.linear,
        )
      ) {
        throw new Error(`Cannot jump to step ${target + 1} while linear mode is active.`);
      }
      if (target > opts.activeStep) {
        const filled = fillCompletedBefore(target, opts.completedSteps, opts.disabledIndices);
        if (filled.length !== opts.completedSteps.length) {
          context.store.set({ activeStep: target, completedSteps: filled });
          opts.onCompletedChange?.(filled);
          opts.onStepChange?.(target);
          return;
        }
      }
      context.store.set({ activeStep: target });
      opts.onStepChange?.(target);
    };

    const next = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Stepper is disabled.");
      }
      let candidate = opts.activeStep + 1;
      while (candidate < opts.stepIds.length && opts.disabledIndices.includes(candidate)) {
        candidate += 1;
      }
      if (candidate >= opts.stepIds.length) {
        throw new Error("Stepper is already on the last available step.");
      }
      const mergedCompleted = Array.from(new Set([...opts.completedSteps, opts.activeStep])).sort(
        (a, b) => a - b,
      );
      context.store.set({ activeStep: candidate, completedSteps: mergedCompleted });
      opts.onCompletedChange?.(mergedCompleted);
      opts.onStepChange?.(candidate);
    };

    const previous = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Stepper is disabled.");
      }
      let candidate = opts.activeStep - 1;
      while (candidate >= 0 && opts.disabledIndices.includes(candidate)) {
        candidate -= 1;
      }
      if (candidate < 0) {
        throw new Error("Stepper is already on the first available step.");
      }
      context.store.set({ activeStep: candidate });
      opts.onStepChange?.(candidate);
    };

    const complete = (step?: number | string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Stepper is disabled.");
      }
      const target = step === undefined ? opts.activeStep : resolveIndex(step);
      if (opts.disabledIndices.includes(target)) {
        throw new Error(`Step ${target + 1} is disabled.`);
      }
      // A completed step unlocks the one after it, so completing a step ahead would let an agent
      // skip it.
      if (opts.linear && target > opts.activeStep && !opts.completedSteps.includes(target)) {
        throw new Error(
          `Cannot complete step ${target + 1} before going to it while linear mode is active.`,
        );
      }
      const nextCompleted = Array.from(new Set([...opts.completedSteps, target])).sort(
        (a, b) => a - b,
      );
      context.store.set({ completedSteps: nextCompleted });
      opts.onCompletedChange?.(nextCompleted);
    };

    const reset = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Stepper is disabled.");
      }
      context.store.set({ activeStep: 0, completedSteps: [] });
      opts.onCompletedChange?.([]);
      opts.onStepChange?.(0);
    };

    return { goTo, next, previous, complete, reset };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        activeStep: state.activeStep,
        completedSteps: state.completedSteps,
        orientation: state.orientation,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-slot": "stepper",
        "data-orientation": state.orientation,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["goTo", "next", "previous", "complete", "reset"],
  },
});

const { Root: StepperRoot } = createParts(stepperPrimitive, {
  root: "nav",
});

export type StepperProps = Omit<ComponentProps<"nav">, "children"> & {
  /** Ordered list of workflow steps to render along the progress rail. */
  steps: StepperStep[];
  /** Controlled 0-based active step index. */
  activeStep?: number;
  /** Initial uncontrolled 0-based active step index. Default: 0 */
  defaultActiveStep?: number;
  /** Callback fired with the step index each time a click, the keyboard, or an agent action picks a step, including the step that is already active. */
  onStepChange?: (stepIndex: number) => void;
  /** Controlled array of 0-based completed step indices. Without it the stepper keeps its own list: a click or agent action that moves forward adds the enabled steps it passes, one that moves back removes none, and an agent `reset` clears it. With a controlled `activeStep`, the steps before it always count as completed too. */
  completedSteps?: number[];
  /** Initial uncontrolled array of 0-based completed step indices. Without it, every step before `defaultActiveStep` starts completed. */
  defaultCompletedSteps?: number[];
  /** Callback fired with the full list of completed step indices when a click, the keyboard, or an agent `goTo` moves forward past steps that were not completed yet, and on every agent `next`, `complete`, and `reset`. */
  onCompletedStepsChange?: (completedSteps: number[]) => void;
  /** Visual layout axis for the progress rail and step labels. Default: "horizontal" */
  orientation?: StepperOrientation;
  /** Lock the steps ahead, for clicks and agent actions alike, except the next enabled step and any step right after a completed one. An agent has to go to a step before it can complete it. Default: false */
  linear?: boolean;
  /** Disable clicking, keyboard activation, and agent transitions across all steps. Default: false */
  disabled?: boolean;
  /** Play synthesized step-up, step-down, and confirm audio cues on step transitions. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof stepperMessages>;
};

/**
 * Multi-step workflow bar supporting horizontal and vertical layouts,
 * a spring-animated progress rail (`scaleX` / `scaleY`), step completion checkmarks,
 * arrow-key focus navigation, opt-in sound, and UI SDK agent actions (`goTo`, `next`, `previous`, `complete`, `reset`).
 */
export function Stepper({
  steps,
  activeStep,
  defaultActiveStep = 0,
  onStepChange,
  completedSteps,
  defaultCompletedSteps,
  onCompletedStepsChange,
  orientation = "horizontal",
  linear = false,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: StepperProps) {
  const t = useMessages("stepper", stepperMessages, labels);
  const { reduced, layout, swap } = useMotionPresets();
  const playStepUp = useSound(stepUpSound, { enabled: sound });
  const playStepDown = useSound(stepDownSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });

  const maxIndex = Math.max(0, steps.length - 1);
  const [internalActive, setInternalActive] = useState(
    Math.min(Math.max(0, defaultActiveStep), maxIndex),
  );
  const [internalCompleted, setInternalCompleted] = useState<number[]>(
    () =>
      defaultCompletedSteps ??
      Array.from({ length: Math.min(Math.max(0, defaultActiveStep), maxIndex) }, (_, idx) => idx),
  );

  const currentStep = Math.min(Math.max(0, activeStep ?? internalActive), maxIndex);

  const resolvedCompleted = useMemo(() => {
    if (completedSteps !== undefined) return completedSteps;
    if (activeStep !== undefined) {
      return Array.from(
        new Set([
          ...internalCompleted,
          ...Array.from({ length: currentStep }, (_, idx) => idx),
        ]),
      ).sort((a, b) => a - b);
    }
    return internalCompleted;
  }, [completedSteps, activeStep, internalCompleted, currentStep]);

  const completedSet = useMemo(() => new Set(resolvedCompleted), [resolvedCompleted]);
  const stepIds = useMemo(() => steps.map((step) => step.id), [steps]);
  const disabledIndices = useMemo(
    () => steps.flatMap((step, index) => (step.disabled ? [index] : [])),
    [steps],
  );

  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const commitStep = (nextIndex: number) => {
    const prev = currentStep;
    if (activeStep === undefined) setInternalActive(nextIndex);
    onStepChange?.(nextIndex);
    if (sound) {
      if (nextIndex > prev) playStepUp();
      else if (nextIndex < prev) playStepDown();
    }
  };

  const commitCompleted = (nextIndices: number[]) => {
    if (completedSteps === undefined) setInternalCompleted(nextIndices);
    onCompletedStepsChange?.(nextIndices);
    if (sound && nextIndices.length === steps.length && steps.length > 0) {
      playConfirm();
    }
  };

  const isStepBlocked = (index: number): boolean => {
    if (disabled || steps[index]?.disabled) return true;
    return !canReachStep(index, currentStep, resolvedCompleted, disabledIndices, linear);
  };

  const handleSelectStep = (index: number) => {
    if (isStepBlocked(index)) return;
    if (index > currentStep) {
      const filled = fillCompletedBefore(index, resolvedCompleted, disabledIndices);
      if (filled.length !== resolvedCompleted.length) commitCompleted(filled);
    }
    commitStep(index);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const prevKey = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
    const nextKey = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";

    let target: number | null = null;
    if (event.key === nextKey) {
      for (let i = index + 1; i < steps.length; i++) {
        if (!isStepBlocked(i)) {
          target = i;
          break;
        }
      }
    } else if (event.key === prevKey) {
      for (let i = index - 1; i >= 0; i--) {
        if (!isStepBlocked(i)) {
          target = i;
          break;
        }
      }
    } else if (event.key === "Home") {
      for (let i = 0; i < steps.length; i++) {
        if (!isStepBlocked(i)) {
          target = i;
          break;
        }
      }
    } else if (event.key === "End") {
      for (let i = steps.length - 1; i >= 0; i--) {
        if (!isStepBlocked(i)) {
          target = i;
          break;
        }
      }
    }

    if (target !== null) {
      event.preventDefault();
      buttonRefs.current[target]?.focus();
    }
  };

  // Compute progress fraction [0, 1] along the rail between first and last step centers.
  const highestReached = Math.max(
    currentStep,
    resolvedCompleted.length > 0 ? Math.max(...resolvedCompleted) : 0,
  );
  const railProgress = steps.length > 1 ? Math.min(1, highestReached / (steps.length - 1)) : 1;

  const isHorizontal = orientation === "horizontal";

  return (
    <StepperRoot
      {...props}
      aria-label={ariaLabel ?? t("navigationLabel")}
      activeStep={currentStep}
      completedSteps={resolvedCompleted}
      orientation={orientation}
      stepIds={stepIds}
      disabledIndices={disabledIndices}
      linear={linear}
      disabled={disabled}
      onStepChange={commitStep}
      onCompletedChange={commitCompleted}
      className={cn("w-full data-[disabled]:opacity-60", className)}
    >
      <div
        className="relative w-full"
        style={{ "--stepper-inset": `${50 / Math.max(1, steps.length)}%` } as CSSProperties}
      >
        {steps.length > 1 ? (
          isHorizontal ? (
            <div
              aria-hidden="true"
              style={{
                left: "var(--stepper-inset)",
                right: "var(--stepper-inset)",
              }}
              className="pointer-events-none absolute top-4 h-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-border"
            >
              <motion.div
                data-slot="stepper-rail"
                initial={false}
                animate={{ scaleX: railProgress }}
                transition={reduced ? { duration: 0.01 } : layout}
                style={{ transformOrigin: "0% 50%" }}
                className="h-full w-full bg-fader-accent"
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 bottom-4 left-4 w-[2px] -translate-x-1/2 overflow-hidden rounded-full bg-border"
            >
              <motion.div
                data-slot="stepper-rail"
                initial={false}
                animate={{ scaleY: railProgress }}
                transition={reduced ? { duration: 0.01 } : layout}
                style={{ transformOrigin: "50% 0%" }}
                className="h-full w-full bg-fader-accent"
              />
            </div>
          )
        ) : null}

        <ol
          className={cn(
            "relative z-10 flex w-full",
            isHorizontal ? "flex-row items-start" : "flex-col gap-5",
          )}
        >
          {steps.map((step, index) => {
            const isCurrent = index === currentStep;
            const isCompleted = completedSet.has(index);
            const status: StepperStepStatus = isCompleted
              ? "completed"
              : isCurrent
                ? "current"
                : "upcoming";
            const blocked = isStepBlocked(index);

            const statusLabel =
              status === "completed"
                ? t("completed")
                : status === "current"
                  ? t("current")
                  : t("upcoming");

            return (
              <li
                key={step.id}
                data-slot="stepper-item"
                data-status={status}
                className={cn(
                  "flex",
                  isHorizontal
                    ? "min-w-0 flex-1 flex-col items-center px-1 text-center"
                    : "items-start gap-3.5 text-left",
                )}
              >
                <button
                  ref={(node) => {
                    buttonRefs.current[index] = node;
                  }}
                  type="button"
                  disabled={blocked}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`${t("stepLabel")} ${index + 1} ${t("of")} ${steps.length}: ${step.title}, ${statusLabel}`}
                  onClick={() => handleSelectStep(index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={cn(
                    "group/step flex cursor-pointer items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    "disabled:cursor-not-allowed disabled:opacity-45",
                    isHorizontal
                      ? "flex-col items-center gap-2"
                      : "w-full flex-row items-start gap-3.5 text-left",
                  )}
                >
                  <span
                    data-slot="stepper-indicator"
                    className={cn(
                      "relative inline-flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums",
                      "transition-[background-color,border-color,color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                      "group-active/step:scale-(--press-scale) motion-reduce:group-active/step:scale-100",
                      isCompleted
                        ? "border-fader-accent bg-fader-accent text-fader-accent-foreground"
                        : isCurrent
                          ? "border-fader-accent bg-card text-foreground ring-4 ring-fader-accent/15"
                          : "border-border-strong bg-card text-muted-foreground group-hover/step:border-foreground/45 group-hover/step:text-foreground",
                    )}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      {isCompleted ? (
                        <motion.span
                          key="check"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, transition: { duration: 0.08 } }}
                          transition={swap}
                          className="inline-flex items-center justify-center"
                        >
                          <Check className="size-3.5 stroke-[2.75]" aria-hidden="true" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="num"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, transition: { duration: 0.08 } }}
                          transition={swap}
                        >
                          {index + 1}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>

                  <span className={cn("flex min-w-0 flex-col gap-0.5", !isHorizontal && "pt-0.5")}>
                    <span
                      className={cn(
                        "text-[13px] font-medium leading-tight transition-colors sm:text-sm",
                        isCurrent || isCompleted ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {step.title}
                    </span>
                    {step.description ? (
                      <span
                        className={cn(
                          "text-xs leading-snug text-muted-foreground",
                          isHorizontal && "hidden sm:inline",
                        )}
                      >
                        {step.description}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </StepperRoot>
  );
}
