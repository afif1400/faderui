"use client";

import {
  announce,
  ariaKeyshortcuts,
  bindPersistentLayer,
  definePrimitive,
  formatShortcut,
  prepareAnnouncements,
  supportsTopLayer,
} from "@ui-sdk/core";
import { registerShortcut } from "@ui-sdk/core/shortcuts";
import type { AgentAction } from "@ui-sdk/react/agent";
import { elementOf } from "@ui-sdk/react/observe";
import { createParts } from "@ui-sdk/react/primitive";
import { Bot } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { RAISED } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { PresenceGate } from "@/lib/presence-gate";
import { useSound } from "@/lib/sound";
import { notifySound } from "@/lib/sounds/notify";
import { cn } from "@/lib/utils";

/** Default English labels for `AgentConfirm`. */
export const agentConfirmMessages = {
  region: "Agent requests",
  press: "The agent wants to press “{label}”",
  pressInside: "The agent wants to press “{button}” in {label}",
  set: "The agent wants to set {label} to {value}",
  turnOn: "The agent wants to turn on {label}",
  turnOff: "The agent wants to turn off {label}",
  run: "The agent wants to run {action} on {label}",
  runWith: "The agent wants to run {action} on {label} with {value}",
  privateValue: "a private value",
  reach: "Press {keys} to answer.",
  allow: "Allow",
  deny: "Deny",
};

/** One agent step waiting for the person's answer. */
export type AgentConfirmRequest = {
  /** Identifies the request while it waits. */
  id: string;
  /** The step as UI SDK passes it to `allow`, with `confirm` when the control is marked. */
  step: AgentAction;
  /** Answers the step: true lets it run, false refuses it. Later calls do nothing. */
  answer: (allowed: boolean) => void;
};

type AllowContext = {
  /** Aborts when the step stops waiting, because the turn was stopped or nobody answered in time. */
  signal: AbortSignal;
};

/** Connects an agent's `allow` callback to the `AgentConfirm` on the page. */
export type AgentConfirmController = {
  /** Pass to `createAgent({ allow })`: asks for marked steps, and for the ones `when` picks; the rest run. */
  allow: (step: AgentAction, context: AllowContext) => boolean | Promise<boolean>;
  /** Asks the person about any step, marked or not. Use it inside an `allow` of your own. */
  ask: (step: AgentAction, context: AllowContext) => Promise<boolean>;
  /** Steps waiting for an answer, oldest first. */
  requests: () => readonly AgentConfirmRequest[];
  /** Calls the listener when a request arrives, is answered, or is withdrawn. Returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
};

/**
 * Makes the link between an agent and the banner. Create it once beside the bridge:
 * `const confirm = createAgentConfirm()`, then `createAgent({ allow: confirm.allow })`
 * and `<AgentConfirm controller={confirm} />`. A step marked with
 * `data-agent-confirm` always asks; `when` adds unmarked steps that should ask too.
 */
export function createAgentConfirm({
  when,
}: {
  /** Picks unmarked steps that should ask too. */
  when?: (step: AgentAction) => boolean;
} = {}): AgentConfirmController {
  let requests: readonly AgentConfirmRequest[] = [];
  let count = 0;
  const listeners = new Set<() => void>();
  const update = (next: readonly AgentConfirmRequest[]) => {
    requests = next;
    for (const listener of listeners) listener();
  };

  const ask = (step: AgentAction, { signal }: AllowContext) =>
    new Promise<boolean>((resolve) => {
      if (signal.aborted) {
        resolve(false);
        return;
      }
      count += 1;
      const id = `request-${count}`;
      const answer = (allowed: boolean) => {
        signal.removeEventListener("abort", withdraw);
        if (!requests.some((request) => request.id === id)) return;
        update(requests.filter((request) => request.id !== id));
        resolve(allowed);
      };
      // The turn was stopped or nobody answered in time: the bridge has already
      // failed the step, so the question only has to leave the page.
      const withdraw = () => answer(false);
      signal.addEventListener("abort", withdraw, { once: true });
      update([...requests, { id, step, answer }]);
    });

  return {
    allow: (step, context) =>
      step.confirm !== undefined || when?.(step) ? ask(step, context) : true,
    ask,
    requests: () => requests,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const NO_REQUESTS: readonly AgentConfirmRequest[] = [];

const agentConfirmPrimitive = definePrimitive({
  name: "agent-confirm",
  options: { waiting: "number", question: "string" },
  // Only a mark's own sentence is shared, which the marked control already shows
  // the agent. A description could hold a value typed into a private field.
  controlled: ["waiting", "question"],
  state: ({ waiting, question }: { waiting: number; question: string | null }) => ({
    waiting,
    question,
  }),
  sync: ({ waiting, question }: { waiting: number; question: string | null }) => ({
    waiting,
    question,
  }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      role: "group",
      bind: (el) => {
        prepareAnnouncements(el.ownerDocument);
        if (el.dataset.placement !== "bottom") return;
        // The step being asked about is often in an open dialog. This keeps the
        // banner above it, and a press here does not close it.
        const release = bindPersistentLayer(el);
        if (!supportsTopLayer()) return release;
        el.popover = "manual";
        el.showPopover();
        return () => {
          release();
          if (el.isConnected) el.hidePopover();
          el.removeAttribute("popover");
        };
      },
    }),
  }),
  // Nothing to call: an agent that could answer would approve itself.
  agent: { actions: [] },
});

const { Root: ConfirmRoot } = createParts(agentConfirmPrimitive, { root: "div" });

const PRIVATE_FIELD =
  'input[type="password"], [autocomplete*="password"], [autocomplete="one-time-code"], [autocomplete^="cc-"]';

/** Whether the step writes to a field whose value should not be spelled out on the page. */
function isPrivate(ref: string) {
  const el = elementOf(ref) as HTMLElement | undefined;
  return Boolean(
    el?.closest("[data-agent-secret]") || el?.matches(PRIVATE_FIELD) || el?.querySelector(PRIVATE_FIELD),
  );
}

const MAX_VALUE = 200;

// Text the agent sends is quoted, so it cannot pass for the app's own words.
function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatValue).join(", ");
  const text = typeof value === "string" ? value : (JSON.stringify(value) ?? String(value));
  const short = text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE)}…` : text;
  return typeof value === "string" ? `“${short}”` : short;
}

// A question that appears under a moving pointer could take a press meant for
// the page, so presses in its first moments are not answers.
const SETTLE_MS = 400;

export type AgentConfirmPlacement = "bottom" | "inline";

export type AgentConfirmProps = Omit<ComponentProps<"div">, "children"> & {
  /** Link to the agent, from `createAgentConfirm({ when })`, made once beside the bridge. Pass its `allow` to `createAgent`. Steps marked with `data-agent-confirm` always ask, and `when(step)` returns true for other steps that should ask too. */
  controller: AgentConfirmController;
  /** `bottom` floats over the page and open dialogs, `inline` sits where you render it. Default: "bottom" */
  placement?: AgentConfirmPlacement;
  /** Move focus to the banner when a question arrives, and back after the answer. Default: false */
  focusOnAsk?: boolean;
  /** Key that moves focus to the banner and back, also from inside an open dialog. `null` turns it off. Default: "F6" */
  shortcut?: string | null;
  /** Play a soft ping when a question arrives. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof agentConfirmMessages>;
};

/**
 * On-page banner that holds an agent's step until a person answers. It shows the
 * control's `data-agent-confirm` sentence and what the agent wants to do, resolves
 * the step with Allow or Deny, and leaves when the turn is stopped or times out.
 */
export function AgentConfirm({
  controller,
  placement = "bottom",
  focusOnAsk = false,
  shortcut = "F6",
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: AgentConfirmProps) {
  const t = useMessages("agent-confirm", agentConfirmMessages, labels);
  const { reduced, panel, swap } = useMotionPresets();
  const playNotify = useSound(notifySound, { enabled: sound });
  const textId = useId();
  const bannerRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const focusInside = useRef(false);
  const cameFrom = useRef<HTMLElement | null>(null);

  const requests = useSyncExternalStore(
    controller.subscribe,
    controller.requests,
    () => NO_REQUESTS,
  );
  const request = requests[0];

  const describe = ({ ref, component, label = component, action, args }: AgentAction) => {
    const [first] = args;
    const value = isPrivate(ref) ? t("privateValue") : args.map(formatValue).join(", ");
    if (action === "press") {
      return typeof first === "string" && first !== label
        ? t("pressInside", { button: first, label })
        : t("press", { label });
    }
    if (action === "setChecked" && typeof first === "boolean") {
      return t(first ? "turnOn" : "turnOff", { label });
    }
    if (action === "setValue") return t("set", { label, value });
    return args.length ? t("runWith", { action, label, value }) : t("run", { action, label });
  };

  const wants = request ? describe(request.step) : "";
  const mark = request?.step.confirm;
  const title = mark ?? wants;

  const onArrive = useRef((_text: string) => {});
  onArrive.current = (text) => {
    shownAt.current = performance.now();
    playNotify();
    const reach = shortcut && !focusOnAsk ? t("reach", { keys: formatShortcut(shortcut) }) : "";
    announce(reach ? `${text}. ${reach}` : text, { priority: "assertive" });
    if (focusOnAsk) bannerRef.current?.focus({ preventScroll: true });
  };
  const requestId = request?.id;
  const spoken = mark ? `${mark}. ${wants}` : wants;
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per question; a label change must not ask again
  useEffect(() => {
    if (requestId) {
      onArrive.current(spoken);
      return;
    }
    // The buttons left with the question; hand focus back instead of dropping it.
    if (!focusInside.current) return;
    focusInside.current = false;
    if (cameFrom.current?.isConnected) cameFrom.current.focus({ preventScroll: true });
  }, [requestId]);

  useEffect(() => {
    if (!requestId || !shortcut) return;
    return registerShortcut(
      shortcut,
      () => {
        const banner = bannerRef.current;
        if (banner?.contains(banner.ownerDocument.activeElement)) {
          cameFrom.current?.focus({ preventScroll: true });
        } else {
          banner?.focus({ preventScroll: true });
        }
      },
      {
        layer: () => bannerRef.current,
        // A function key types nothing, so it also works from a text field.
        allowInInput: /^F\d+$/i.test(shortcut) || "modifier",
        description: t("region"),
      },
    );
  }, [requestId, shortcut, t]);

  const answer = (allowed: boolean, source?: string) => {
    if (source === "agent" || performance.now() - shownAt.current < SETTLE_MS) return;
    request?.answer(allowed);
  };

  return (
    <ConfirmRoot
      key={placement}
      {...props}
      aria-label={ariaLabel ?? t("region")}
      waiting={requests.length}
      question={mark ?? null}
      data-placement={placement}
      className={cn(
        "w-full",
        placement === "bottom" &&
          "pointer-events-none fixed inset-x-0 top-auto bottom-0 z-[60] flex h-auto max-w-none justify-center overflow-visible border-0 bg-transparent px-4 pt-0 pb-[max(1rem,env(safe-area-inset-bottom))]",
        className,
      )}
    >
      <AnimatePresence initial={false}>
        {request ? (
          <PresenceGate key="banner">
            {({ gate }) => (
              <motion.div
                ref={bannerRef}
                inert={gate.inert}
                style={gate.style}
                // The answer belongs to the person: the agent never sees the buttons.
                data-agent-hidden=""
                data-slot="agent-confirm-banner"
                role="group"
                aria-labelledby={textId}
                aria-keyshortcuts={shortcut ? ariaKeyshortcuts(shortcut) : undefined}
                tabIndex={-1}
                onFocus={(event) => {
                  const from = event.relatedTarget;
                  if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
                    cameFrom.current = from;
                  }
                  focusInside.current = true;
                }}
                onBlur={(event) => {
                  const to = event.relatedTarget;
                  if (to && !event.currentTarget.contains(to)) focusInside.current = false;
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Escape") return;
                  event.preventDefault();
                  answer(false);
                }}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0.12 } }
                    : { opacity: 0, y: 8, transition: { duration: 0.14, ease: EASE_OUT } }
                }
                transition={panel}
                className={cn(
                  "flex w-full flex-wrap items-center gap-x-4 gap-y-3 p-3.5 text-foreground outline-none",
                  RAISED,
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  placement === "bottom"
                    ? // Over the page, not in it, so its shadow is deeper.
                      "max-w-xl rounded-2xl [--mat-shadow:0_20px_50px_-16px_rgb(0_0_0/0.28)] dark:[--mat-shadow:inset_0_1px_0_rgb(255_255_255/0.05),0_20px_50px_-16px_rgb(0_0_0/0.7)]"
                    : "rounded-xl",
                )}
              >
                {/* Keyed by question: the next one in line fades in over the same banner. */}
                <motion.div
                  key={request.id}
                  id={textId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={swap}
                  className="flex min-w-0 flex-[1_1_14rem] items-start gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fader-accent text-fader-accent-foreground"
                  >
                    <Bot className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 self-center">
                    <p className="text-sm leading-5 font-medium text-pretty break-words text-foreground">
                      {title}
                    </p>
                    {mark ? (
                      <p className="mt-0.5 text-sm leading-5 text-pretty break-words text-muted-foreground">
                        {wants}
                      </p>
                    ) : null}
                  </div>
                </motion.div>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    aria-describedby={textId}
                    onClick={(_event, { source }) => answer(false, source)}
                  >
                    {t("deny")}
                  </Button>
                  <Button
                    aria-describedby={textId}
                    onClick={(_event, { source }) => answer(true, source)}
                  >
                    {t("allow")}
                  </Button>
                </div>
              </motion.div>
            )}
          </PresenceGate>
        ) : null}
      </AnimatePresence>
    </ConfirmRoot>
  );
}
