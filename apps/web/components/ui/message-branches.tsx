"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, animate, motion } from "motion/react";
import {
  Children,
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for MessageBranches. */
export const messageBranchesMessages = {
  label: "Message versions",
  previous: "Previous version",
  next: "Next version",
  position: "{current} of {count}",
  spoken: "Version {current} of {count}",
  arrived: "Version {count} is ready",
};

/** What moved to another version: a button, a key, an agent's step, or a new version the app follows. */
export type MessageBranchesReason = "press" | "keyboard" | "agent" | "new-version";

type BranchesOptions = {
  value?: number;
  defaultValue?: number;
  count: number;
  disabled?: boolean;
  followLatest?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<MessageBranchesReason>) => void;
};

const clamp = (value: number, count: number) => Math.min(Math.max(1, Math.round(value)), Math.max(1, count));

const messageBranchesPrimitive = definePrimitive({
  name: "message-branches",
  options: {
    value: "number",
    defaultValue: "number",
    count: "number",
    disabled: "boolean",
    followLatest: "boolean",
    onValueChange: "callback",
  },
  // The version on screen, counting from 1, and how many there are.
  controlled: ["value", "count", "disabled"],
  state: (options: BranchesOptions) => ({
    value: clamp(options.value ?? options.defaultValue ?? options.count, options.count),
    count: Math.max(1, options.count),
    disabled: Boolean(options.disabled),
  }),
  sync: (options: BranchesOptions) => ({
    count: Math.max(1, options.count),
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: clamp(options.value, options.count) } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let count = context.options().count;

    // A version the person is not looking at never pulls them away, unless the
    // app asked with `followLatest`. One that disappears moves them to the last.
    context.onOptions((options) => {
      const grew = options.count > count;
      count = options.count;
      if (options.value !== undefined) return;
      const { value } = context.store.get();
      if (grew && options.followLatest) change("value", clamp(options.count, options.count), { reason: "new-version" });
      else if (value > options.count) context.store.set({ value: clamp(options.count, options.count) });
    });

    const goTo = (target: number, reason: MessageBranchesReason, event?: Event): boolean | undefined => {
      const options = context.options();
      const total = Math.max(1, options.count);
      if (options.disabled) throw new Error("Message versions are disabled.");
      if (typeof target !== "number" || !Number.isInteger(target) || target < 1 || target > total) {
        throw new Error(`This message has versions 1 to ${total}, not ${String(target)}.`);
      }
      const current = context.store.get().value;
      if (target === current) return undefined;
      const asked = change("value", target, { reason, event });
      if (!asked) throw new Error(`The app kept version ${current} of ${total}.`);
      // Controlled: `false` tells the agent the page still shows another version.
      // It waits a moment for the app and fails the step if nothing comes.
      return context.store.get().value === target ? undefined : false;
    };

    const step = (by: 1 | -1, reason: MessageBranchesReason, event?: Event) => {
      const { value, count: total } = context.store.get();
      const target = value + by;
      if (target < 1) throw new Error(`Already on the first version, 1 of ${total}.`);
      if (target > total) throw new Error(`Already on the last version, ${total} of ${total}.`);
      return goTo(target, reason, event);
    };

    return {
      /** Shows a version, counting from 1. */
      goTo: (version: number) => goTo(version, "agent"),
      /** Shows the next version. */
      next: () => step(1, "agent"),
      /** Shows the previous version. */
      previous: () => step(-1, "agent"),
      /** A person's press on a pager button; does nothing at an end. */
      press: (by: 1 | -1, event?: Event) => {
        const { value, count: total, disabled } = context.store.get();
        if (disabled || value + by < 1 || value + by > total) return;
        try {
          step(by, "press", event);
        } catch {
          // A refusal shows as the version staying where it is.
        }
      },
      keydown: (event: KeyboardEvent) => {
        const { value, count: total, disabled } = context.store.get();
        const target =
          event.key === "ArrowLeft"
            ? value - 1
            : event.key === "ArrowRight"
              ? value + 1
              : event.key === "Home"
                ? 1
                : event.key === "End"
                  ? total
                  : null;
        if (target === null) return;
        event.preventDefault();
        if (disabled || target < 1 || target > total || target === value) return;
        try {
          goTo(target, "keyboard", event);
        } catch {
          // As with a press.
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ value: state.value, count: state.count, disabled: state.disabled }),
      attrs: (state) => ({ "data-disabled": state.disabled ? "" : undefined }),
    }),
    pager: slot({
      role: "group",
      on: { keydown: (event, { api }) => api.keydown(event as KeyboardEvent) },
    }),
    previous: slot({
      attrs: (state) => ({
        type: "button",
        // Kept in the tab order at the end, so focus is not dropped there.
        "aria-disabled": state.disabled || state.value <= 1 ? "true" : undefined,
      }),
      press: ({ api }, event) => api.press(-1, event),
    }),
    next: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.disabled || state.value >= state.count ? "true" : undefined,
      }),
      press: ({ api }, event) => api.press(1, event),
    }),
  }),
  agent: {
    actions: ["goTo", "next", "previous"],
    // One version has nowhere to go, so the agent is not shown it.
    shown: (state) => state.count > 1,
  },
});

const {
  Root: BranchesRoot,
  Pager: BranchesPager,
  Previous: BranchesPrevious,
  Next: BranchesNext,
} = createParts(messageBranchesPrimitive, {
  root: "div",
  pager: "div",
  previous: "button",
  next: "button",
});

const STEP_BUTTON = cn(
  "inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
  "transition-[background-color,color,opacity,scale] duration-150 ease-[var(--ease-fader-out)]",
  "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  "aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground aria-disabled:active:scale-100",
);

/** How far a version travels as it trades places with the next, in px. */
const SLIDE = 20;

export type MessageBranchesProps = Omit<ComponentProps<"div">, "children" | "defaultValue"> & {
  /** One child per version, oldest first, such as each reply after a regenerate or each text after an edit. */
  children?: ReactNode;
  /** Version shown when the app controls it, counting from 1. */
  value?: number;
  /** Version shown first. Default: the newest */
  defaultValue?: number;
  /** Callback fired with the version asked for and its change details; `details.cancel()` refuses it. */
  onValueChange?: (value: number, details: ChangeDetails<MessageBranchesReason>) => void;
  /** Move to a new version when one is added. Off, a person reading an older one stays where they are. Default: false */
  followLatest?: boolean;
  /** Blocks moving between versions, for people and agents. Default: false */
  disabled?: boolean;
  /** Controls on the same row after the pager, such as `MessageActions` for the version shown. */
  actions?: ReactNode;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof messageBranchesMessages>;
};

/**
 * Goes through the versions of one chat message after a regenerate or an edit:
 * previous, next and "2 of 3", with each version sliding in from the side it
 * comes from and the height following. A version that arrives while the person
 * reads an older one waits for them, marked on the next button. Nothing shows
 * for a single version. An agent reads the version and the count, and can go
 * to another.
 */
export function MessageBranches({
  children,
  value,
  defaultValue,
  onValueChange,
  followLatest = false,
  disabled = false,
  actions,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: MessageBranchesProps) {
  const t = useMessages("message-branches", messageBranchesMessages, labels);
  const { reduced, layout, swap } = useMotionPresets();
  const versions = Children.toArray(children);
  const count = Math.max(1, versions.length);
  const pagerId = useId();

  return (
    <BranchesRoot
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      count={count}
      disabled={disabled}
      followLatest={followLatest}
      // Rendered at once, so a step can tell whether the app took the version.
      onValueChange={(next, details) => {
        if (details.reason === "new-version") onValueChange?.(next, details);
        else flushSync(() => onValueChange?.(next, details));
      }}
      aria-label={ariaLabel ?? t("label")}
      className={cn("flex min-w-0 flex-col gap-1.5 data-[disabled]:opacity-60", className)}
    >
      {(state) => (
        <BranchesBody
          versions={versions}
          current={state.value}
          count={state.count}
          reduced={reduced}
          layout={layout}
          swap={swap}
          pagerId={pagerId}
          actions={actions}
          t={t}
        />
      )}
    </BranchesRoot>
  );
}

type BodyProps = {
  versions: ReactNode[];
  current: number;
  count: number;
  reduced: boolean;
  layout: ReturnType<typeof useMotionPresets>["layout"];
  swap: ReturnType<typeof useMotionPresets>["swap"];
  pagerId: string;
  actions?: ReactNode;
  t: (key: keyof typeof messageBranchesMessages, values?: Record<string, string | number>) => string;
};

function BranchesBody({ versions, current, count, reduced, layout, swap, pagerId, actions, t }: BodyProps) {
  const frame = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  const shown = useRef(current);
  const direction = useRef(0);
  if (shown.current !== current) {
    direction.current = current > shown.current ? 1 : -1;
    shown.current = current;
  }

  // The highest version the person has seen; a newer one is marked until they get there.
  const [seen, setSeen] = useState(current);
  if (current > seen) setSeen(current);
  const unseen = count > seen && current < count;

  const [said, setSaid] = useState("");
  const lastCount = useRef(count);
  const lastCurrent = useRef(current);
  useEffect(() => {
    if (current !== lastCurrent.current) {
      lastCurrent.current = current;
      lastCount.current = count;
      setSaid(t("spoken", { current, count }));
      return;
    }
    if (count > lastCount.current && current < count) setSaid(t("arrived", { count }));
    lastCount.current = count;
  }, [current, count, t]);

  // The height of whatever is shown, kept for the next swap.
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    height.current = el.offsetHeight;
    const observer = new ResizeObserver(() => {
      if (!frame.current?.style.height) height.current = el.offsetHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // On a swap the frame glides from the old height to the new one, then lets go,
  // so a reply that keeps streaming grows as it normally would.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per version change
  useLayoutEffect(() => {
    const box = frame.current;
    const el = inner.current;
    if (!box || !el) return;
    const from = height.current;
    const to = el.offsetHeight;
    height.current = to;
    if (reduced || !from || Math.abs(from - to) < 1) return;
    box.style.height = `${from}px`;
    box.style.overflow = "hidden";
    const run = animate(box, { height: [from, to] }, layout);
    run.then(() => {
      box.style.height = "";
      box.style.overflow = "";
    });
    return () => {
      run.stop();
      box.style.height = "";
      box.style.overflow = "";
    };
  }, [current]);

  const offset = reduced ? 0 : SLIDE;
  const variants = {
    enter: (dir: number) => ({ opacity: 0, x: dir * offset, filter: reduced ? "blur(0px)" : "blur(4px)" }),
    center: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: (dir: number) => ({
      opacity: 0,
      x: -dir * offset * 0.6,
      filter: reduced ? "blur(0px)" : "blur(3px)",
      transition: { duration: reduced ? 0.12 : 0.16, ease: EASE_OUT },
    }),
  };

  // The raw template, so each number can roll in its own place, in any word order.
  const template = t("position");

  return (
    <>
      <div ref={frame} className="min-w-0">
        <div ref={inner} className="relative min-w-0">
          <AnimatePresence initial={false} mode="popLayout" custom={direction.current}>
            <motion.div
              key={current}
              custom={direction.current}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={reduced ? { duration: 0.14, ease: EASE_OUT } : { ...layout, opacity: { duration: 0.22, ease: EASE_OUT } }}
              className="min-w-0"
            >
              {versions[current - 1]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {count > 1 || actions ? (
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {count > 1 ? (
        <BranchesPager aria-labelledby={pagerId} className="-ml-1.5 flex w-fit items-center gap-0.5 text-xs text-muted-foreground">
          <span id={pagerId} className="sr-only">
            {t("spoken", { current, count })}
          </span>
          <BranchesPrevious aria-label={t("previous")} className={STEP_BUTTON}>
            <ChevronLeft aria-hidden="true" className="size-4" />
          </BranchesPrevious>
          <span aria-hidden="true" className="inline-flex min-w-9 items-center justify-center gap-1 font-medium tabular-nums">
            {template.split(/(\{current\}|\{count\})/).map((piece, index) =>
              piece === "{current}" ? (
                <RollingCounter key="current" value={current} size="sm" className="text-xs text-foreground" />
              ) : piece === "{count}" ? (
                <RollingCounter key="count" value={count} size="sm" className="text-xs" />
              ) : piece ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one template never move
                <span key={index}>{piece.trim()}</span>
              ) : null,
            )}
          </span>
          <BranchesNext aria-label={t("next")} className={cn(STEP_BUTTON, "relative")}>
            <ChevronRight aria-hidden="true" className="size-4" />
            {/* A newer version is waiting: a small mark, not a pull. */}
            <AnimatePresence initial={false}>
              {unseen ? (
                <motion.span
                  key="new"
                  aria-hidden="true"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.3 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: reduced ? 1 : 0.3, transition: { duration: 0.12 } }}
                  transition={swap}
                  className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-fader-accent ring-2 ring-card"
                />
              ) : null}
            </AnimatePresence>
          </BranchesNext>
        </BranchesPager>
      ) : null}
          {count > 1 && actions ? <span aria-hidden="true" className="h-4 w-px bg-border" /> : null}
          {actions}
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
    </>
  );
}
