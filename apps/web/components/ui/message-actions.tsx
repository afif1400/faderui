"use client";

import { type ChangeDetails, createChange, createRovingFocus, definePrimitive } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { Check, Copy, Pencil, RefreshCw, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for MessageActions. */
export const messageActionsMessages = {
  toolbarLabel: "Message actions",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Could not copy",
  helpful: "Helpful",
  notHelpful: "Not helpful",
  markedHelpful: "Marked helpful",
  markedNotHelpful: "Marked not helpful",
  feedbackRemoved: "Feedback removed",
  feedbackNotSaved: "Feedback was not saved",
  regenerate: "Regenerate",
  regenerating: "Regenerating",
  edit: "Edit",
  actionFailed: "{action} did not go through",
};

/** A person's verdict on a reply: helpful, not helpful, or none. */
export type MessageFeedback = "up" | "down" | null;

/** An action of the app's own in the row, such as Share or Read aloud. */
export type MessageAction = {
  /** Unique id; an agent runs it by this id or by its label. */
  id: string;
  /** Name read by screen readers and agents. */
  label: string;
  /** Icon shown in the button. */
  icon: ReactNode;
  /** Runs the action; return `false`, throw or reject when it did not go through. */
  onSelect: () => unknown;
};

type MessageActionsReason = "item-press" | "imperative";

type BuiltIn = "copy" | "helpful" | "not-helpful" | "regenerate" | "edit";

type MessageActionsPrimitiveOptions = {
  feedback?: MessageFeedback;
  defaultFeedback?: MessageFeedback;
  onFeedbackChange?: (feedback: MessageFeedback, details: ChangeDetails<MessageActionsReason>) => void;
  feedbackOffered: boolean;
  copyText?: string;
  onCopy?: (text: string) => void;
  onRegenerate?: () => unknown;
  onEdit?: () => unknown;
  actions: MessageAction[];
  labels: Record<BuiltIn, string>;
  resetMs: number;
  disabled?: boolean;
};

/** The actions the row shows, in order, as `{ value, label }`. */
function listOf(options: MessageActionsPrimitiveOptions) {
  const list: { value: string; label: string }[] = [];
  if (options.copyText !== undefined) list.push({ value: "copy", label: options.labels.copy });
  if (options.feedbackOffered) {
    list.push({ value: "helpful", label: options.labels.helpful }, { value: "not-helpful", label: options.labels["not-helpful"] });
  }
  if (options.onRegenerate) list.push({ value: "regenerate", label: options.labels.regenerate });
  if (options.onEdit) list.push({ value: "edit", label: options.labels.edit });
  for (const action of options.actions) list.push({ value: action.id, label: action.label });
  return list;
}

const words = (text: string) => text.toLowerCase().replace(/[\s_-]+/g, " ").trim();

const messageActionsPrimitive = definePrimitive({
  name: "message-actions",
  options: {
    feedback: "string",
    defaultFeedback: "string",
    onFeedbackChange: "callback",
    feedbackOffered: "boolean",
    copyText: "string",
    onCopy: "callback",
    onRegenerate: "action",
    onEdit: "action",
    actions: "value",
    labels: "value",
    resetMs: "number",
    disabled: "boolean",
  },
  // The verdict and whether the reply sits on the clipboard; what the row
  // offers is in `items`.
  controlled: ["feedback", "copied", "disabled"],
  state: (options: MessageActionsPrimitiveOptions) => ({
    feedback: (options.feedback !== undefined ? options.feedback : (options.defaultFeedback ?? null)) as MessageFeedback,
    copied: false,
    copyFailed: false,
    /** The action that last did not go through. */
    failed: null as string | null,
    /** The action still running. */
    running: null as string | null,
    pending: false,
    disabled: Boolean(options.disabled),
    focused: null as string | null,
  }),
  sync: (options: MessageActionsPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.feedback !== undefined ? { feedback: options.feedback } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;
    context.onDestroy(() => {
      destroyed = true;
      clearTimeout(timer);
    });
    const roving = createRovingFocus(context, {
      slot: "action",
      key: "focused",
      orientation: () => "horizontal",
      loop: () => true,
    });

    const guard = () => {
      if (context.options().disabled) throw new Error("Message actions are disabled.");
    };
    const offered = (value: string) => listOf(context.options()).some((item) => item.value === value);
    const refuse = (what: string): never => {
      const names = listOf(context.options()).map((item) => item.value);
      throw new Error(`This message offers no ${what}. It offers: ${names.join(", ") || "nothing"}.`);
    };

    /** Runs an app callback, marks it while it runs, and says when it did not go through. */
    const perform = async (id: string, run: () => unknown) => {
      guard();
      if (context.store.get().running === id) return "It is already running.";
      context.store.set({ running: id, pending: true, failed: null });
      let ok = true;
      try {
        ok = (await run()) !== false;
      } catch {
        ok = false;
      }
      if (destroyed) return;
      context.store.set({ running: null, pending: false, failed: ok ? null : id });
      if (!ok) throw new Error(`The app reported that ${id} did not go through.`);
    };

    const setFeedback = (value: unknown, event?: Event) => {
      guard();
      const raw = value === null || value === undefined ? "" : words(String(value));
      const next: MessageFeedback =
        raw === "up" || raw === "helpful"
          ? "up"
          : raw === "down" || raw === "not helpful"
            ? "down"
            : raw === "" || raw === "none" || raw === "null"
              ? null
              : refuse(`feedback "${String(value)}"; use "up", "down" or "none"`);
      if (!offered("helpful")) refuse("feedback");
      return change("feedback", next, { reason: event ? "item-press" : "imperative", event });
    };

    const copy = async () => {
      guard();
      const { copyText, resetMs, onCopy } = context.options();
      if (copyText === undefined) refuse("copy");
      const text = copyText ?? "";
      context.store.set({ pending: true });
      clearTimeout(timer);
      let failed = false;
      try {
        if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
        await navigator.clipboard.writeText(text);
      } catch {
        failed = true;
      }
      if (destroyed) return;
      context.store.set({ pending: false, copied: !failed, copyFailed: failed });
      if (resetMs > 0) timer = setTimeout(() => context.store.set({ copied: false, copyFailed: false }), resetMs);
      if (failed) throw new Error("The browser did not allow a write to the clipboard.");
      onCopy?.(text);
    };

    const regenerate = () => {
      const { onRegenerate } = context.options();
      if (!onRegenerate) return refuse("regenerate");
      return perform("regenerate", onRegenerate);
    };

    const edit = () => {
      const { onEdit } = context.options();
      if (!onEdit) return refuse("edit");
      return perform("edit", onEdit);
    };

    return {
      roving,
      items: () => listOf(context.options()),
      /** Sets the verdict: "up", "down", or "none" to take it back. */
      setFeedback,
      /** Takes the verdict back. */
      clearFeedback: () => setFeedback(null),
      /** Writes the reply to the clipboard. */
      copy,
      /** Asks the app for a new reply. */
      regenerate,
      /** Asks the app to edit the message. */
      edit,
      /** Runs any action the row offers, by its id or label. */
      run: (action: string, event?: Event) => {
        const wanted = words(String(action ?? ""));
        const found = listOf(context.options()).find(
          (item) => words(item.value) === wanted || words(item.label) === wanted,
        );
        if (!found) return refuse(`"${String(action)}"`);
        switch (found.value) {
          case "copy":
            return copy();
          case "helpful":
          case "not-helpful": {
            const kind = found.value === "helpful" ? "up" : "down";
            return setFeedback(context.store.get().feedback === kind ? null : kind, event);
          }
          case "regenerate":
            return regenerate();
          case "edit":
            return edit();
          default: {
            const custom = context.options().actions.find((item) => item.id === found.value);
            return perform(found.value, () => custom?.onSelect());
          }
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "toolbar",
      keys: { none: "Each action handles the arrow keys itself." },
      state: (state) => ({
        feedback: state.feedback,
        copied: state.copied,
        copyFailed: state.copyFailed,
        failed: state.failed,
        running: state.running,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "aria-orientation": "horizontal",
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    action: slot<{ value: string }>({
      focus: "roving",
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        tabindex: part.api.roving.tabIndex(state, part),
        disabled: state.disabled ? "" : undefined,
        "aria-pressed":
          part.key === "helpful" ? String(state.feedback === "up") : part.key === "not-helpful" ? String(state.feedback === "down") : undefined,
        "aria-busy": state.running === part.key ? "true" : undefined,
        "data-running": state.running === part.key ? "" : undefined,
      }),
      // Results show on screen and are announced; rejections are for an agent's step.
      press: ({ api, key }, event) => {
        try {
          const result = api.run(key, event);
          if (result instanceof Promise) result.catch(() => {});
        } catch {}
      },
      on: {
        keydown: (event, { el, api }) => {
          if (el) api.roving.keydown(event as KeyboardEvent, el as HTMLElement);
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
  agent: {
    actions: ["copy", "setFeedback", "clearFeedback", "regenerate", "edit", "run"],
    items: (api) => api.items(),
  },
});

type MessageActionsHandle = ReturnType<typeof usePrimitive<typeof messageActionsPrimitive>>;

const BUTTON_CLASS = cn(
  "relative inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
  "transition-[color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
  "hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:text-muted-foreground",
  "aria-pressed:text-foreground",
  "before:absolute before:inset-0 before:rounded-full before:bg-surface-2 before:opacity-0 before:transition-opacity before:duration-150 hover:enabled:before:opacity-100",
);

function ActionPart({
  handle,
  value,
  label,
  children,
}: {
  handle: MessageActionsHandle;
  value: string;
  label: string;
  children: ReactNode;
}) {
  return usePart(handle, "action", { value }, { "aria-label": label, title: label, className: BUTTON_CLASS, children }, "button");
}

/** An icon that trades places with the next one on a spring. */
function SwapIcon({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  const { reduced, swap } = useMotionPresets();
  const away = reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(3px)" };
  return (
    <span aria-hidden="true" className="relative inline-flex size-4 items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={id}
          initial={away}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={away}
          transition={swap}
          className={cn("inline-flex", className)}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** A thumb that tips toward its verdict when chosen. */
function Thumb({ kind, on }: { kind: "up" | "down"; on: boolean }) {
  const { reduced } = useMotionPresets();
  const Icon = kind === "up" ? ThumbsUp : ThumbsDown;
  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={reduced ? {} : on ? { rotate: [0, kind === "up" ? -16 : 16, 0], scale: [1, 1.18, 1] } : { rotate: 0, scale: 1 }}
      transition={reduced ? { duration: 0 } : { duration: 0.42, times: [0, 0.4, 1], ease: "easeOut" }}
      className="relative inline-flex"
    >
      <Icon className={cn("size-4 transition-[fill] duration-200", on && "fill-current/20")} />
    </motion.span>
  );
}

/** Says what the last verdict did: saved, taken back, or not saved. */
function FeedbackWatch({
  value,
  request,
  onSettled,
}: {
  value: MessageFeedback;
  request: { value: MessageFeedback; source: string } | null;
  onSettled: (saved: boolean, value: MessageFeedback, source: string) => void;
}) {
  const settled = useRef(onSettled);
  settled.current = onSettled;
  useEffect(() => {
    if (!request) return;
    if (value === request.value) {
      settled.current(true, value, request.source);
      return;
    }
    // A controlled row waits for the app; a second is what UI SDK's agent bridge gives it too.
    const timer = setTimeout(() => settled.current(false, value, request.source), 1000);
    return () => clearTimeout(timer);
  }, [value, request]);
  return null;
}

export type MessageActionsProps = Omit<ComponentProps<"div">, "children" | "onCopy"> & {
  /** Plain text Copy writes to the clipboard. Without it no Copy button is shown. */
  copyText?: string;
  /** Callback fired with the copied text after the clipboard took it. */
  onCopy?: (text: string) => void;
  /** Verdict when the app controls it: `"up"`, `"down"` or `null`. */
  feedback?: MessageFeedback;
  /** Verdict the row starts with. Default: null */
  defaultFeedback?: MessageFeedback;
  /** Callback fired with the verdict asked for and its change details; `details.cancel()` refuses it. Without it no feedback buttons are shown. */
  onFeedbackChange?: (feedback: MessageFeedback, details: ChangeDetails<MessageActionsReason>) => void;
  /** Asks the app for a new reply; return `false`, throw or reject when it did not go through. Without it no Regenerate button is shown. */
  onRegenerate?: () => unknown;
  /** Asks the app to edit the message; return `false`, throw or reject when it did not go through. Without it no Edit button is shown. */
  onEdit?: () => unknown;
  /** Actions of the app's own, shown after the built-in ones. Default: [] */
  actions?: MessageAction[];
  /** Milliseconds before the copied check turns back into the copy icon; 0 keeps it. Default: 1600 */
  resetMs?: number;
  /** Blocks every action, for people and agents. Default: false */
  disabled?: boolean;
  /** Play a tick on feedback and a chime on copy. Default: false */
  sound?: boolean;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof messageActionsMessages>;
};

/**
 * The row under a chat reply: copy, helpful and not helpful, regenerate,
 * edit, and actions of the app's own. Feedback is one choice that can be
 * taken back, and its highlight glides between the two thumbs. Copy says so
 * when the browser refuses. An agent reads the verdict and what the row
 * offers, and runs any of it.
 */
export function MessageActions({
  copyText,
  onCopy,
  feedback,
  defaultFeedback,
  onFeedbackChange,
  onRegenerate,
  onEdit,
  actions = [],
  resetMs = 1600,
  disabled = false,
  sound = false,
  labels,
  className,
  ...props
}: MessageActionsProps) {
  const t = useMessages("message-actions", messageActionsMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const group = useId();
  const [request, setRequest] = useState<{ value: MessageFeedback; source: string } | null>(null);
  const [said, setSaid] = useState("");

  const options: MessageActionsPrimitiveOptions = {
    feedback,
    defaultFeedback: feedback === undefined ? defaultFeedback : undefined,
    onFeedbackChange: (next, details) => {
      onFeedbackChange?.(next, details);
      if (details.canceled) {
        setRequest(null);
        setSaid(t("feedbackNotSaved"));
        return;
      }
      setRequest({ value: next, source: details.source });
    },
    // A verdict nobody listens to would do nothing, so it needs the callback.
    feedbackOffered: onFeedbackChange !== undefined,
    copyText,
    onCopy: (text) => {
      playConfirm();
      onCopy?.(text);
    },
    onRegenerate,
    onEdit,
    actions,
    labels: { copy: t("copy"), helpful: t("helpful"), "not-helpful": t("notHelpful"), regenerate: t("regenerate"), edit: t("edit") },
    resetMs,
    disabled,
  };
  const handle = usePrimitive(messageActionsPrimitive, options);
  // Read from this render's props: the primitive takes new options after it.
  const offer = listOf(options);
  const offered = new Set(offer.map((item) => item.value));

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      "aria-label": props["aria-label"] ?? t("toolbarLabel"),
      className: cn("relative flex w-fit max-w-full flex-wrap items-center gap-0.5", className),
      children: (state) => {
        const copyState = state.copied ? "copied" : state.copyFailed ? "failed" : "idle";
        const failedLabel = state.failed
          ? (offer.find((item) => item.value === state.failed)?.label ?? state.failed)
          : "";
        const live =
          copyState === "copied"
            ? t("copied")
            : copyState === "failed"
              ? t("copyFailed")
              : state.failed
                ? t("actionFailed", { action: failedLabel })
                : state.running === "regenerate"
                  ? t("regenerating")
                  : said;

        return (
          <>
            <FeedbackWatch
              value={state.feedback}
              request={request}
              onSettled={(saved, value, source) => {
                setRequest(null);
                if (!saved) {
                  setSaid(t("feedbackNotSaved"));
                  return;
                }
                setSaid(value === "up" ? t("markedHelpful") : value === "down" ? t("markedNotHelpful") : t("feedbackRemoved"));
                // A person hears their own choice land; an agent's never makes a sound.
                if (source !== "agent") playTick({ pitch: value === null ? 0.9 : value === "up" ? 1.1 : 1 });
              }}
            />
            {offered.has("copy") ? (
              <ActionPart handle={handle} value="copy" label={t("copy")}>
                <SwapIcon
                  id={copyState}
                  className={cn(copyState === "copied" && "text-success", copyState === "failed" && "text-destructive")}
                >
                  {copyState === "copied" ? (
                    <Check className="size-4" />
                  ) : copyState === "failed" ? (
                    <X className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </SwapIcon>
              </ActionPart>
            ) : null}
            {offered.has("helpful") ? (
              <LayoutGroup id={group}>
                {(["up", "down"] as const).map((kind) => (
                  <ActionPart
                    key={kind}
                    handle={handle}
                    value={kind === "up" ? "helpful" : "not-helpful"}
                    label={kind === "up" ? t("helpful") : t("notHelpful")}
                  >
                    {/* One highlight, shared by both thumbs, glides to the verdict. */}
                    {state.feedback === kind ? (
                      <motion.span
                        aria-hidden="true"
                        layoutId="verdict"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-surface-3"
                      />
                    ) : null}
                    <Thumb kind={kind} on={state.feedback === kind} />
                  </ActionPart>
                ))}
              </LayoutGroup>
            ) : null}
            {offered.has("regenerate") ? (
              <ActionPart handle={handle} value="regenerate" label={t("regenerate")}>
                <RefreshCw
                  aria-hidden="true"
                  className={cn(
                    "relative size-4",
                    state.running === "regenerate" && "animate-spin motion-reduce:animate-none",
                    state.failed === "regenerate" && "text-destructive",
                  )}
                />
              </ActionPart>
            ) : null}
            {offered.has("edit") ? (
              <ActionPart handle={handle} value="edit" label={t("edit")}>
                <Pencil aria-hidden="true" className={cn("relative size-4", state.failed === "edit" && "text-destructive")} />
              </ActionPart>
            ) : null}
            {actions.map((action) => (
              <ActionPart key={action.id} handle={handle} value={action.id} label={action.label}>
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative inline-flex size-4 items-center justify-center [&_svg]:size-4",
                    state.running === action.id && "animate-pulse motion-reduce:animate-none",
                    state.failed === action.id && "text-destructive",
                  )}
                >
                  {action.icon}
                </span>
              </ActionPart>
            ))}
            <span className="sr-only" aria-live="polite">
              {live}
            </span>
          </>
        );
      },
    },
    "div",
  );
}
