"use client";

import {
  createReorder,
  definePrimitive,
  elements,
  type ReorderDraft,
  type ReorderMessage,
  type ReorderReason,
} from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ArrowUp, Check, ChevronDown, ChevronUp, GripVertical, Pause, Pencil, Play, X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import {
  type ComponentProps,
  type FocusEvent as ReactFocusEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Button } from "@/components/ui/button";
import { EASE_IN, EASE_OUT, EASE_OUT_CSS } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for MessageQueue. */
export const messageQueueMessages = {
  label: "Queued messages",
  count: "{count} queued",
  next: "Next",
  sent: "Sent",
  paused: "Paused",
  pause: "Pause queue",
  resume: "Resume queue",
  reorder: "Reorder message {position}",
  reorderHint: "Space picks it up, the arrows move it, Space drops it and Escape puts it back.",
  moveUp: "Move message {position} up",
  moveDown: "Move message {position} down",
  edit: "Edit message {position}",
  editLabel: "Queued message {position}",
  save: "Save",
  cancel: "Cancel",
  remove: "Remove message {position}",
  removeBlank: "Remove",
  sendNow: "Send message {position} now",
  showMore: "Show {count} more",
  showLess: "Show less",
  grabbed: "Picked up {label}, position {position} of {total}.",
  moved: "{label}, position {position} of {total}.",
  dropped: "Dropped {label} at position {position} of {total}.",
  putBack: "{label} is back at position {position} of {total}.",
  saidQueued: "Queued: {text}",
  saidSent: "Sent: {text}",
  saidRemoved: "Removed: {text}",
  saidSaved: "Saved",
  saidPaused: "Queue paused",
  saidResumed: "Queue resumed",
  notChanged: "That change did not go through.",
  notSent: "Did not send \u201c{text}\u201d. Try again.",
};

type Messages = typeof messageQueueMessages;
type Translate = (key: keyof Messages, values?: Record<string, string | number>) => string;

/** One message waiting for the agent to finish. */
export type QueuedMessage = {
  /** Stable unique identifier, kept while the message is edited or moved. */
  id: string;
  /** What the person wrote, sent as it reads here. */
  text: string;
};

/** What a change to the queue did. */
export type MessageQueueChangeReason = "edit" | "remove" | "move";

export type MessageQueueChangeDetails = {
  /** Whether a message was edited, removed or moved. */
  reason: MessageQueueChangeReason;
  /** The message that changed. */
  id: string;
  /** A person, or an agent the queue lets in with `allowAgent`. */
  source: "person" | "agent";
};

type Command =
  | { type: "edit"; id: string; text: string }
  | { type: "remove"; id: string }
  | { type: "move"; id: string; index: number }
  | { type: "sendNow"; id: string }
  | { type: "setPaused"; paused: boolean };

type QueueOptions = {
  order: string[];
  messages: QueuedMessage[];
  paused: boolean;
  disabled: boolean;
  reduced: boolean;
  canChange: boolean;
  canSend: boolean;
  canPause: boolean;
  onOrder?: (order: string[], details: { reason: ReorderReason; event?: Event }) => boolean;
  onCommand?: (command: Command) => undefined | Promise<void>;
  describe?: (key: string) => string | undefined;
  say?: (message: ReorderMessage) => string;
};

/** How far a sent message rises as it leaves for the conversation, in px. */
const RISE = 14;

const short = (text: string, max = 48) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}\u2026` : flat;
};

const sameItems = (a: readonly QueuedMessage[], b: readonly QueuedMessage[]) =>
  a.length === b.length && a.every((item, index) => item.id === b[index]?.id && item.text === b[index]?.text);

// Items that a list rearranges glide from where they were to where they land.
// The item under the pointer follows the pointer instead, until it drops.
function glide(list: () => HTMLElement[], commit: () => void, reduced: boolean) {
  if (reduced) return commit();
  const before = new Map(list().map((el) => [el, el.getBoundingClientRect().top]));
  flushSync(commit);
  const items = list().filter((el) => !el.hasAttribute("data-dragging"));
  for (const el of items) {
    for (const running of el.getAnimations()) if (running.id === "message-queue-glide") running.cancel();
  }
  for (const el of items) {
    const from = before.get(el);
    if (from === undefined) continue;
    const by = from - el.getBoundingClientRect().top;
    if (Math.abs(by) < 0.5) continue;
    el.animate(
      { transform: [`translateY(${by}px)`, "none"] },
      { id: "message-queue-glide", duration: 240, easing: EASE_OUT_CSS },
    );
  }
}

const AGENT_ACTIONS = ["edit", "remove", "move", "sendNow", "setPaused"] as const;

// One definition, built twice: the agent's actions are part of a primitive's
// definition, so a queue that keeps agents out has none to list.
const build = (actions: readonly (typeof AGENT_ACTIONS)[number][]) =>
  definePrimitive({
    name: "message-queue",
    options: {
      order: "value",
      messages: "value",
      paused: "boolean",
      disabled: "boolean",
      reduced: "boolean",
      canChange: "boolean",
      canSend: "boolean",
      canPause: "boolean",
      onOrder: "action",
      onCommand: "action",
      describe: "action",
      say: "action",
    },
    // The queue in order, as an agent reads it, and whether it waits. Not
    // "items": the agent bridge reads a state key by that name as choices.
    controlled: ["messages", "paused", "disabled"],
    state: (options: QueueOptions) => ({
      order: options.order,
      messages: options.messages.map(({ id, text }) => ({ id, text })),
      paused: Boolean(options.paused),
      disabled: Boolean(options.disabled),
      moving: null as ReorderDraft | null,
    }),
    sync: (options: QueueOptions) => ({
      order: options.order,
      messages: options.messages.map(({ id, text }) => ({ id, text })),
      paused: Boolean(options.paused),
      disabled: Boolean(options.disabled),
    }),
    api: (context) => {
      const options = () => context.options() as QueueOptions;
      const reorder = createReorder<{ order: string[]; moving: ReorderDraft | null }>(context, {
        slot: "item",
        key: "order",
        draft: "moving",
        set: (value, details) => options().onOrder?.(value, details) ?? false,
        disabled: () => context.store.get().disabled || !options().canChange,
        label: (key) => options().describe?.(key),
        message: (message) => options().say?.(message) ?? message.label,
        step: (commit) =>
          glide(() => elements(context, "item").map((part) => part.el as HTMLElement), commit, options().reduced),
      });

      const open = (needs: "canChange" | "canSend" | "canPause") => {
        if (context.store.get().disabled) throw new Error("The queue is disabled.");
        if (needs === "canChange" && !options().canChange) throw new Error("This queue takes no changes.");
        if (needs === "canSend" && !options().canSend) throw new Error("This queue has no send now.");
        if (needs === "canPause" && !options().canPause) throw new Error("This queue cannot be paused.");
      };
      const find = (id: string) => {
        const { messages } = context.store.get();
        const index = messages.findIndex((item) => item.id === id);
        if (index === -1) {
          const known = messages.map((item) => item.id).join(", ") || "none";
          throw new Error(`No queued message "${String(id)}". Queued: ${known}.`);
        }
        return index;
      };
      const run = (command: Command) => options().onCommand?.(command);

      return {
        reorder,
        /** Replaces the text of a queued message. */
        edit: (id: string, text: string) => {
          open("canChange");
          find(id);
          if (typeof text !== "string" || !text.trim()) {
            throw new Error("A queued message needs text. To take it out, use remove.");
          }
          return run({ type: "edit", id, text: text.trim() });
        },
        /** Takes a message out of the queue without sending it. */
        remove: (id: string) => {
          open("canChange");
          find(id);
          return run({ type: "remove", id });
        },
        /** Moves a message to a position, counting from 1. */
        move: (id: string, position: number) => {
          open("canChange");
          const from = find(id);
          const total = context.store.get().messages.length;
          if (typeof position !== "number" || !Number.isInteger(position) || position < 1 || position > total) {
            throw new Error(`Positions run from 1 to ${total}, not ${String(position)}.`);
          }
          if (from === position - 1) return undefined;
          return run({ type: "move", id, index: position - 1 });
        },
        /** Sends a message now, ahead of the queue. */
        sendNow: (id: string) => {
          open("canSend");
          find(id);
          return run({ type: "sendNow", id });
        },
        /** Holds the queue, or lets it go on. */
        setPaused: (paused: boolean) => {
          open("canPause");
          if (typeof paused !== "boolean") throw new Error("setPaused takes true or false.");
          if (context.store.get().paused === paused) return undefined;
          return run({ type: "setPaused", paused });
        },
      };
    },
    slots: (slot) => ({
      root: slot({
        role: "group",
        state: (state) => ({ messages: state.messages, paused: state.paused, disabled: state.disabled }),
        attrs: (state) => ({
          "data-paused": state.paused ? "" : undefined,
          "data-disabled": state.disabled ? "" : undefined,
        }),
      }),
      list: slot({
        role: "list",
        state: (state, { api }) => ({ order: api.reorder.order(state) }),
      }),
      item: slot<{ value: string }>({
        role: "listitem",
        props: { value: "key" },
        attrs: (state, part) => ({
          "data-moving": part.api.reorder.moving(state, part.key) ? "" : undefined,
          "data-dragging": part.api.reorder.dragging(state, part.key) ? "" : undefined,
        }),
        bind: (el, part) => part.api.reorder.bind(el, part),
      }),
      handle: slot<{ value: string }>({
        props: { value: "key" },
        attrs: (state, part) => ({
          type: "button",
          "data-moving": part.api.reorder.moving(state, part.key) ? "" : undefined,
          style: "touch-action:none",
        }),
        on: {
          keydown: (event, { api, key }) => {
            api.reorder.keydown(event as KeyboardEvent, key);
          },
          pointerdown: (event, { api, key }) => api.reorder.pointerdown(event as PointerEvent, key),
        },
      }),
    }),
    agent: {
      actions: [...actions],
      // An empty queue has nothing to read.
      shown: (state) => state.messages.length > 0,
    },
  });

const closedQueue = build([]);
const openQueue = build(AGENT_ACTIONS);

const CLOSED = createParts(closedQueue, { root: "div", list: "ul", item: "li", handle: "button" });
const OPEN = createParts(openQueue, { root: "div", list: "ul", item: "li", handle: "button" });

const KEYFRAMES =
  "@keyframes faderui-queue-fuse{from{transform:translateY(-100%)}to{transform:translateY(100%)}}" +
  "@media (prefers-reduced-motion: reduce){.faderui-queue-fuse{animation:none !important;opacity:.7}}";

const ICON_BUTTON =
  "size-7 text-muted-foreground hover:text-foreground data-[disabled]:opacity-40 [&_svg]:size-3.5";

export type MessageQueueProps = Omit<ComponentProps<"div">, "children" | "onChange"> & {
  /** The messages waiting, in the order they will be sent. The app adds to it and takes from it. */
  items: QueuedMessage[];
  /** Callback fired with the whole queue after an edit, a removal or a move. Without it the queue is read-only. */
  onItemsChange?: (items: QueuedMessage[], details: MessageQueueChangeDetails) => void;
  /** Sends a message ahead of the queue. Return `false`, throw or reject when it did not go; the app takes the message out of `items` when it did. Without it, no Send now button. */
  onSendNow?: (item: QueuedMessage) => unknown;
  /** Whether the queue is held. The app does not send while it is. Default: false */
  paused?: boolean;
  /** Callback fired when a person, or an allowed agent, pauses or resumes. Without it, no pause button. */
  onPausedChange?: (paused: boolean, details: { source: "person" | "agent" }) => void;
  /** Callback fired with the id of the message a person is editing, and `null` when they finish. Hold that message until then, or it goes out as it was before the edit. */
  onEditingChange?: (id: string | null) => void;
  /** How many messages show before the rest fold under "Show N more". Default: 3 */
  maxVisible?: number;
  /** Lets an agent edit, remove, move, send and pause. Off, an agent only reads the queue. Default: false */
  allowAgent?: boolean;
  /** Blocks every change, for people and agents. Default: false */
  disabled?: boolean;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<Messages>;
};

/**
 * The messages a person writes while the agent is still working, held in a
 * short list above the prompt. Each can be edited, removed, dragged or moved
 * with the keyboard, or sent at once. When the app sends the next one it rises
 * out of the list toward the conversation. An agent reads the queue in order;
 * it changes it only when `allowAgent` is on.
 */
export function MessageQueue({
  items,
  onItemsChange,
  onSendNow,
  paused = false,
  onPausedChange,
  onEditingChange,
  maxVisible = 3,
  allowAgent = false,
  disabled = false,
  labels,
  className,
  "aria-label": ariaLabel,
  onFocus,
  ...props
}: MessageQueueProps) {
  const t = useMessages("message-queue", messageQueueMessages, labels) as Translate;
  const { reduced, swap, layout } = useMotionPresets();
  const Parts = allowAgent ? OPEN : CLOSED;
  const hintId = useId();

  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [said, setSaid] = useState("");

  // The app hears it before it paints, so it can hold the message from the first moment.
  const tellEditing = useRef(onEditingChange);
  tellEditing.current = onEditingChange;
  const toldEditing = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (toldEditing.current === editing) return;
    toldEditing.current = editing;
    tellEditing.current?.(editing);
  }, [editing]);

  const latest = useRef({ items, paused });
  latest.current = { items, paused };
  const rootRef = useRef<HTMLDivElement>(null);
  // Messages this queue took out; anything else that leaves was sent.
  const removed = useRef(new Set<string>());
  const lastFocus = useRef<{ id: string; control: string } | null>(null);
  const focusNext = useRef<{ index: number; control: string } | { id: string; control: string } | null>(null);

  const limit = Number.isFinite(maxVisible) ? Math.max(1, Math.floor(maxVisible)) : Number.POSITIVE_INFINITY;
  const folded = !expanded && items.length > limit;
  const visible = folded ? items.slice(0, limit) : items;
  const hidden = items.length - visible.length;
  const canChange = Boolean(onItemsChange);
  const canSend = Boolean(onSendNow);

  const apply = (next: QueuedMessage[], details: MessageQueueChangeDetails) => {
    if (details.reason === "remove") removed.current.add(details.id);
    flushSync(() => onItemsChange?.(next, details));
    if (sameItems(latest.current.items, next)) {
      setNotice("");
      return true;
    }
    removed.current.delete(details.id);
    setNotice(t("notChanged"));
    return false;
  };

  const send = async (id: string, source: "person" | "agent") => {
    const item = latest.current.items.find((entry) => entry.id === id);
    if (!item || !onSendNow) return false;
    let result: unknown;
    try {
      result = await onSendNow(item);
    } catch {
      result = false;
    }
    if (result === false) {
      setNotice(t("notSent", { text: short(item.text, 32) }));
      if (source === "agent") throw new Error(`The app did not send "${short(item.text, 32)}".`);
      return false;
    }
    setNotice("");
    return true;
  };

  // An agent's step. A change the app does not make fails the step, and the
  // same refusal shows on screen.
  const command = (cmd: Command): undefined | Promise<void> => {
    const list = latest.current.items;
    const kept = () => new Error("The app kept the queue as it was.");
    if (cmd.type === "setPaused") {
      flushSync(() => onPausedChange?.(cmd.paused, { source: "agent" }));
      if (latest.current.paused === cmd.paused) return undefined;
      setNotice(t("notChanged"));
      throw kept();
    }
    if (cmd.type === "sendNow") return send(cmd.id, "agent").then(() => undefined);
    let next: QueuedMessage[];
    if (cmd.type === "edit") next = list.map((item) => (item.id === cmd.id ? { ...item, text: cmd.text } : item));
    else if (cmd.type === "remove") next = list.filter((item) => item.id !== cmd.id);
    else {
      const moving = list.find((item) => item.id === cmd.id) as QueuedMessage;
      next = list.filter((item) => item.id !== cmd.id);
      next.splice(cmd.index, 0, moving);
    }
    if (!apply(next, { reason: cmd.type, id: cmd.id, source: "agent" })) throw kept();
    return undefined;
  };

  // The order the list commits covers only what shows; folded messages keep their place after it.
  const reorderVisible = (order: string[]) => {
    const list = latest.current.items;
    const byId = new Map(list.map((item) => [item.id, item]));
    const shown = order.map((id) => byId.get(id)).filter((item): item is QueuedMessage => Boolean(item));
    const next = [...shown, ...list.filter((item) => !order.includes(item.id))];
    const before = list.map((item) => item.id);
    const id = order.find((key) => {
      const a = before.filter((other) => other !== key);
      const b = next.map((item) => item.id).filter((other) => other !== key);
      return a.every((other, index) => other === b[index]);
    });
    return apply(next, { reason: "move", id: id ?? order[0] ?? "", source: "person" });
  };

  const person = (source: string) => !disabled && (source !== "agent" || allowAgent);

  const pressRemove = (id: string, index: number) => {
    focusNext.current = { index, control: "remove" };
    apply(
      latest.current.items.filter((item) => item.id !== id),
      { reason: "remove", id, source: "person" },
    );
  };

  const pressMove = (id: string, by: 1 | -1) => {
    const list = latest.current.items;
    const from = list.findIndex((item) => item.id === id);
    const to = from + by;
    if (from === -1 || to < 0 || to >= list.length) return;
    const next = [...list];
    next.splice(from, 1);
    next.splice(to, 0, list[from] as QueuedMessage);
    // A button stays under focus as its row glides; the row it is in keeps it.
    focusNext.current = { id, control: by < 0 ? "up" : "down" };
    const root = rootRef.current;
    const rows = () => Array.from(root?.querySelectorAll<HTMLElement>("[data-slot='message-queue-item']") ?? []);
    glide(rows, () => apply(next, { reason: "move", id, source: "person" }), reduced);
  };

  const save = (id: string, text: string) => {
    const trimmed = text.trim();
    const index = latest.current.items.findIndex((item) => item.id === id);
    if (!trimmed) {
      setEditing(null);
      pressRemove(id, index);
      return;
    }
    const current = latest.current.items[index];
    if (current && current.text === trimmed) {
      focusNext.current = { id, control: "edit" };
      setEditing(null);
      return;
    }
    const ok = apply(
      latest.current.items.map((item) => (item.id === id ? { ...item, text: trimmed } : item)),
      { reason: "edit", id, source: "person" },
    );
    if (!ok) return;
    focusNext.current = { id, control: "edit" };
    setEditing(null);
    setSaid(t("saidSaved"));
  };

  // Announce what arrived, what was sent and what was taken out, and keep focus
  // inside the queue when the row that held it leaves.
  const seen = useRef(items);
  useLayoutEffect(() => {
    const before = seen.current;
    seen.current = items;
    if (before === items) return;
    const now = new Set(items.map((item) => item.id));
    const gone = before.filter((item) => !now.has(item.id));
    const was = new Set(before.map((item) => item.id));
    const added = items.filter((item) => !was.has(item.id));
    for (const item of added) removed.current.delete(item.id);
    const sent = gone.filter((item) => !removed.current.has(item.id));
    const taken = gone.filter((item) => removed.current.has(item.id));
    if (sent[0]) setSaid(t("saidSent", { text: short(sent[0].text) }));
    else if (taken[0]) setSaid(t("saidRemoved", { text: short(taken[0].text) }));
    else if (added[0]) setSaid(t("saidQueued", { text: short(added[0].text) }));
    if (editing && !now.has(editing)) setEditing(null);

    const focus = lastFocus.current;
    const root = rootRef.current;
    if (!focusNext.current && focus && gone.some((item) => item.id === focus.id) && root) {
      const active = document.activeElement;
      if (!active || active === document.body || root.contains(active)) {
        const index = before.findIndex((item) => item.id === focus.id);
        focusNext.current = { index: Math.min(index, items.length - 1), control: focus.control };
      }
    }
  });

  // Puts focus where the last change asked: a row by id, or the row now at an index.
  useLayoutEffect(() => {
    const target = focusNext.current;
    const root = rootRef.current;
    if (!target || !root) return;
    focusNext.current = null;
    const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-slot='message-queue-item']:not([inert])"));
    const row =
      "id" in target
        ? rows.find((el) => el.dataset.id === target.id)
        : (rows[Math.min(target.index, rows.length - 1)] ?? null);
    const control =
      row?.querySelector<HTMLElement>(`[data-control='${target.control}']:not([data-disabled]):not([disabled])`) ??
      row?.querySelector<HTMLElement>("[data-control]:not([data-disabled]):not([disabled])");
    if (control) {
      control.focus({ preventScroll: true });
      return;
    }
    focusAfter(root);
  });

  const describe = (key: string) => {
    const item = latest.current.items.find((entry) => entry.id === key);
    return item ? short(item.text, 40) : undefined;
  };
  const say = (message: ReorderMessage) => {
    const values = { label: message.label, position: message.position, total: message.total };
    if (message.type === "grab") return t("grabbed", values);
    if (message.type === "drop") return t("dropped", values);
    if (message.type === "cancel") return t("putBack", values);
    return t("moved", values);
  };

  const template = t("count");
  const showPause = Boolean(onPausedChange);

  return (
    <Parts.Root
      {...props}
      ref={rootRef}
      order={visible.map((item) => item.id)}
      messages={items}
      paused={paused}
      disabled={disabled}
      reduced={reduced}
      canChange={canChange}
      canSend={canSend}
      canPause={showPause && !disabled}
      onOrder={(order: string[]) => reorderVisible(order)}
      onCommand={command}
      describe={describe}
      say={say}
      aria-label={ariaLabel ?? t("label")}
      onFocus={(event: ReactFocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        const target = event.target as HTMLElement;
        const row = target.closest<HTMLElement>("[data-slot='message-queue-item']");
        const control = target.closest<HTMLElement>("[data-control]")?.dataset.control;
        lastFocus.current = row?.dataset.id && control ? { id: row.dataset.id, control } : null;
      }}
      className={cn("min-w-0", className)}
    >
      <style href="faderui-message-queue" precedence="medium">
        {KEYFRAMES}
      </style>
      <span id={hintId} className="sr-only">
        {t("reorderHint")}
      </span>
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
      <AnimatePresence initial={false}>
        {items.length > 0 ? (
          <motion.div
            key="panel"
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto", transition: { ...layout, opacity: { duration: 0.18, ease: EASE_OUT } } }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.14 } }
                : { opacity: 0, height: 0, transition: { ...layout, opacity: { duration: 0.16, ease: EASE_IN } } }
            }
            className="overflow-hidden"
          >
            <div
              className={cn(
                "rounded-2xl border border-border bg-surface-1 p-1.5 shadow-xs",
                "data-[disabled]:opacity-60",
                disabled && "opacity-60",
              )}
            >
              <div className="flex min-h-8 items-center gap-2 py-0.5 pr-0.5 pl-2.5">
                <span className="inline-flex min-w-0 items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                  {template.split(/(\{count\})/).map((piece, index) =>
                    piece === "{count}" ? (
                      <RollingCounter key="count" value={items.length} size="sm" className="text-xs text-foreground" />
                    ) : piece ? (
                      // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one template never move
                      <span key={index}>{piece.trim()}</span>
                    ) : null,
                  )}
                </span>
                <AnimatePresence initial={false}>
                  {paused ? (
                    <motion.span
                      key="paused"
                      initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      transition={swap}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-1.5 py-px text-[11px] font-medium text-foreground"
                    >
                      <Pause aria-hidden="true" className="size-2.5 fill-current" />
                      {t("paused")}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
                {showPause ? (
                  <div data-agent-hidden="" className="ml-auto">
                    <Button
                      variant="ghost"
                      size="icon"
                      data-control="pause"
                      disabled={disabled}
                      aria-label={paused ? t("resume") : t("pause")}
                      className={ICON_BUTTON}
                      onClick={(_event, { source }) => {
                        if (!person(source)) return;
                        const want = !paused;
                        flushSync(() => onPausedChange?.(want, { source: "person" }));
                        if (latest.current.paused !== want) setNotice(t("notChanged"));
                        else {
                          setNotice("");
                          setSaid(t(want ? "saidPaused" : "saidResumed"));
                        }
                      }}
                    >
                      {paused ? <Play aria-hidden="true" className="fill-current" /> : <Pause aria-hidden="true" className="fill-current" />}
                    </Button>
                  </div>
                ) : null}
              </div>
              <AnimatePresence initial={false}>
                {notice ? (
                  <motion.p
                    key="notice"
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={reduced ? { duration: 0.12 } : layout}
                    className="overflow-hidden px-2.5 text-xs text-[color-mix(in_oklab,var(--color-destructive)_70%,var(--color-foreground))]"
                  >
                    <span className="block pb-1.5">{notice}</span>
                  </motion.p>
                ) : null}
              </AnimatePresence>
              <Parts.List className="flex flex-col">
                <AnimatePresence initial={false} custom={removed.current}>
                  {visible.map((item, index) => (
                    <Row
                      key={item.id}
                      Item={Parts.Item}
                      Handle={Parts.Handle}
                      item={item}
                      index={index}
                      count={items.length}
                      first={index === 0}
                      paused={paused}
                      editing={editing === item.id}
                      canChange={canChange}
                      canSend={canSend}
                      disabled={disabled}
                      reduced={reduced}
                      hintId={hintId}
                      removed={removed.current}
                      t={t}
                      onEdit={() => setEditing(item.id)}
                      onCancel={() => {
                        focusNext.current = { id: item.id, control: "edit" };
                        setEditing(null);
                      }}
                      onSave={(text) => save(item.id, text)}
                      onRemove={(source) => person(source) && pressRemove(item.id, index)}
                      onMove={(by, source) => person(source) && pressMove(item.id, by)}
                      onSend={(source) => (person(source) ? send(item.id, "person") : undefined)}
                    />
                  ))}
                </AnimatePresence>
              </Parts.List>
              {items.length > limit ? (
                <div data-agent-hidden="" className="flex justify-center pt-0.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    data-control="fold"
                    aria-expanded={!folded}
                    className="h-7 gap-1 px-2.5 text-muted-foreground hover:text-foreground"
                    onClick={() => setExpanded(folded)}
                  >
                    {folded ? t("showMore", { count: hidden }) : t("showLess")}
                    {folded ? <ChevronDown aria-hidden="true" className="size-3.5" /> : <ChevronUp aria-hidden="true" className="size-3.5" />}
                  </Button>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Parts.Root>
  );
}

// When the last row leaves, focus goes to what follows the queue, usually the prompt.
function focusAfter(root: HTMLElement) {
  const candidates = document.querySelectorAll<HTMLElement>(
    "button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])",
  );
  for (const el of candidates) {
    if (root.contains(el) || el.closest("[inert]")) continue;
    if (!(root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
    if (!el.getClientRects().length) continue;
    el.focus({ preventScroll: true });
    return;
  }
}

type RowProps = {
  Item: (typeof OPEN)["Item"] | (typeof CLOSED)["Item"];
  Handle: (typeof OPEN)["Handle"] | (typeof CLOSED)["Handle"];
  item: QueuedMessage;
  index: number;
  count: number;
  first: boolean;
  paused: boolean;
  editing: boolean;
  canChange: boolean;
  canSend: boolean;
  disabled: boolean;
  reduced: boolean;
  hintId: string;
  removed: Set<string>;
  t: Translate;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (text: string) => void;
  onRemove: (source: string) => void;
  onMove: (by: 1 | -1, source: string) => void;
  onSend: (source: string) => Promise<boolean> | undefined;
};

function Row({
  Item,
  Handle,
  item,
  index,
  count,
  first,
  paused,
  editing,
  canChange,
  canSend,
  disabled,
  reduced,
  hintId,
  removed,
  t,
  onEdit,
  onCancel,
  onSave,
  onRemove,
  onMove,
  onSend,
}: RowProps) {
  const present = useIsPresent();
  // Read as the row leaves: taken out by the queue, or sent by the app.
  const sent = !present && !removed.has(item.id);
  const textId = useId();
  const position = index + 1;
  const ItemPart = Item as (typeof OPEN)["Item"];
  const HandlePart = Handle as (typeof OPEN)["Handle"];

  const variants = {
    enter: reduced ? { opacity: 0 } : { opacity: 0, height: 0, y: 6 },
    shown: { opacity: 1, height: "auto", y: 0 },
    leave: (taken: Set<string>) =>
      reduced
        ? { opacity: 0, transition: { duration: 0.14 } }
        : taken.has(item.id)
          ? // Removed: it folds away where it stood.
            { opacity: 0, height: 0, x: -10, transition: { duration: 0.22, ease: EASE_IN } }
          : // Sent: it rises toward the conversation, then the gap closes.
            {
              opacity: [1, 1, 0],
              y: -RISE,
              height: 0,
              transition: {
                y: { duration: 0.34, ease: EASE_OUT },
                opacity: { duration: 0.34, times: [0, 0.45, 1] },
                height: { duration: 0.26, delay: 0.14, ease: EASE_OUT },
              },
            },
  };

  return (
    <ItemPart
      value={item.id}
      data-id={item.id}
      inert={!present || undefined}
      className={cn(
        "group/row relative",
        "data-[dragging]:z-10 data-[dragging]:[translate:var(--drag-x,0px)_var(--drag-y,0px)]",
      )}
    >
      <motion.div
        variants={variants}
        custom={removed}
        initial="enter"
        animate="shown"
        exit="leave"
        transition={
          reduced
            ? { duration: 0.14 }
            : { height: { type: "spring", visualDuration: 0.28, bounce: 0 }, default: { duration: 0.22, ease: EASE_OUT } }
        }
        className={cn(!present && "overflow-hidden")}
      >
        <div className="pb-1">
          <div
            className={cn(
              "relative flex min-h-10 items-start gap-1 rounded-xl border border-transparent py-1 pr-1 pl-1 transition-[background-color,border-color,box-shadow,scale] duration-200",
              "hover:bg-surface-2/70",
              "group-data-[moving]/row:border-border-strong group-data-[moving]/row:bg-card group-data-[moving]/row:shadow-md",
              "group-data-[dragging]/row:scale-[1.015] group-data-[dragging]/row:shadow-lg",
              editing && "border-border bg-card",
              sent && "border-border bg-card",
            )}
          >
            {first && present && !editing ? <Fuse paused={paused} /> : null}
            {canChange && !editing ? (
              <HandlePart
                value={item.id}
                disabled={disabled}
                data-control="handle"
                aria-label={t("reorder", { position })}
                aria-describedby={`${textId} ${hintId}`}
                className={cn(
                  "mt-0.5 inline-flex size-7 shrink-0 cursor-grab items-center justify-center rounded-full text-ink-3",
                  "transition-colors hover:bg-surface-3 hover:text-foreground active:cursor-grabbing",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  "data-[moving]:text-foreground disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent",
                )}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {sent ? (
                    <motion.span
                      key="sent"
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                    >
                      <Check aria-hidden="true" className="size-3.5 text-foreground" />
                    </motion.span>
                  ) : (
                    <motion.span key="grip" exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.1 } }}>
                      <GripVertical aria-hidden="true" className="size-3.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </HandlePart>
            ) : !editing ? (
              <span aria-hidden="true" className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center text-ink-3">
                {sent ? <Check className="size-3.5 text-foreground" /> : <span className="size-1 rounded-full bg-current" />}
              </span>
            ) : null}
            {editing ? (
              <Editor item={item} position={position} t={t} onCancel={onCancel} onSave={onSave} />
            ) : (
              <>
                <p
                  id={textId}
                  className={cn(
                    "min-w-0 flex-1 self-center py-1 text-sm leading-5 text-foreground [overflow-wrap:anywhere]",
                    "line-clamp-2",
                    paused && "text-muted-foreground",
                  )}
                >
                  {first && !paused ? (
                    <span className="mr-1.5 inline-flex translate-y-[-1px] items-center rounded-full bg-[color-mix(in_oklab,var(--color-fader-accent)_14%,transparent)] px-1.5 align-middle text-[10px] leading-4 font-medium text-[color-mix(in_oklab,var(--color-fader-accent)_55%,var(--color-foreground))]">
                      {sent ? t("sent") : t("next")}
                    </span>
                  ) : null}
                  {item.text}
                </p>
                {canChange || canSend ? (
                  <div data-agent-hidden="" className="flex shrink-0 items-center self-start">
                    {canChange ? (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-control="up"
                          disabled={disabled || index === 0}
                          focusableWhenDisabled
                          aria-label={t("moveUp", { position })}
                          className={cn(ICON_BUTTON, "sr-only focus-visible:not-sr-only focus-visible:inline-flex")}
                          onClick={(_event, { source }) => onMove(-1, source)}
                        >
                          <ChevronUp aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-control="down"
                          disabled={disabled || index === count - 1}
                          focusableWhenDisabled
                          aria-label={t("moveDown", { position })}
                          className={cn(ICON_BUTTON, "sr-only focus-visible:not-sr-only focus-visible:inline-flex")}
                          onClick={(_event, { source }) => onMove(1, source)}
                        >
                          <ChevronDown aria-hidden="true" />
                        </Button>
                      </>
                    ) : null}
                    {canSend ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        data-control="send"
                        disabled={disabled}
                        aria-label={t("sendNow", { position })}
                        className={ICON_BUTTON}
                        onClick={(_event, { source }) => onSend(source)}
                      >
                        <ArrowUp aria-hidden="true" />
                      </Button>
                    ) : null}
                    {canChange ? (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-control="edit"
                          disabled={disabled}
                          aria-label={t("edit", { position })}
                          className={ICON_BUTTON}
                          onClick={(_event, { source }) => !disabled && source !== "agent" && onEdit()}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-control="remove"
                          disabled={disabled}
                          aria-label={t("remove", { position })}
                          className={ICON_BUTTON}
                          onClick={(_event, { source }) => onRemove(source)}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </motion.div>
    </ItemPart>
  );
}

// The next message to go carries a slow light along its edge while the queue
// runs, and holds still when it is paused.
function Fuse({ paused }: { paused: boolean }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-y-3 left-0 w-[2px] overflow-hidden rounded-full">
      <span
        className={cn(
          "absolute inset-0 rounded-full transition-colors duration-300",
          paused ? "bg-border" : "bg-[color-mix(in_oklab,var(--color-fader-accent)_14%,transparent)]",
        )}
      />
      {paused ? null : (
        <span
          className="faderui-queue-fuse absolute inset-x-0 top-0 h-full rounded-full bg-[linear-gradient(to_bottom,transparent,color-mix(in_oklab,var(--color-fader-accent)_65%,transparent),transparent)]"
          style={{ animation: "faderui-queue-fuse 2.8s cubic-bezier(.45,0,.55,1) infinite" }}
        />
      )}
    </span>
  );
}

function Editor({
  item,
  position,
  t,
  onCancel,
  onSave,
}: {
  item: QueuedMessage;
  position: number;
  t: Translate;
  onCancel: () => void;
  onSave: (text: string) => void;
}): ReactNode {
  const [draft, setDraft] = useState(item.text);
  const field = useRef<HTMLTextAreaElement>(null);
  const blank = !draft.trim();

  // Grows with the text, from one line up to a few.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again on each change of the draft
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [draft]);

  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  return (
    <form
      className="flex min-w-0 flex-1 flex-col gap-1.5 p-0.5"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <textarea
        ref={field}
        value={draft}
        rows={1}
        aria-label={t("editLabel", { position })}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onCancel();
          } else if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onSave(draft);
          }
        }}
        className="block w-full min-w-0 resize-none rounded-lg bg-transparent px-1.5 py-1 text-sm leading-5 text-foreground outline-none pointer-coarse:text-base focus-visible:ring-2 focus-visible:ring-ring/20"
      />
      <div className="flex items-center justify-end gap-1">
        <Button variant="ghost" size="sm" className="h-7" onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button variant={blank ? "destructive" : "primary"} size="sm" className="h-7" type="submit">
          {blank ? t("removeBlank") : t("save")}
        </Button>
      </div>
    </form>
  );
}
