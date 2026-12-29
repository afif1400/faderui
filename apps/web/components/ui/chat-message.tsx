"use client";

import { definePrimitive } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EASE_OUT } from "@/lib/ease";
import { useLocale, useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for ChatMessage. */
export const chatMessageMessages = {
  userAuthor: "You",
  assistantAuthor: "Assistant",
  systemAuthor: "System",
  sending: "Sending",
  streaming: "Writing",
  sent: "Sent",
  failed: "Not sent",
  retry: "Retry",
  retryFailed: "Retry did not go through",
};

/** Who wrote a turn: the person, the assistant, or the system. */
export type ChatMessageRole = "user" | "assistant" | "system";

/** Where a turn is: on its way, still arriving, delivered, or not delivered. */
export type ChatMessageStatus = "sending" | "streaming" | "sent" | "failed";

/** What a Chat Message tells the thread around it, such as a Conversation. */
export type ChatThreadEntry = {
  /** Stable id of the message for as long as it is on the page. */
  id: string;
  /** Who wrote it. */
  role: ChatMessageRole;
  /** Name shown for the author. */
  author: string;
  /** Delivery status. */
  status: ChatMessageStatus;
  /** The message element. */
  element: HTMLElement;
  /** Reads the message's plain text now. */
  text: () => string;
};

/** The thread a Chat Message reports to. A Conversation provides it. */
export type ChatThread = {
  /** Whether a message mounting now arrived after the thread first rendered, and so animates in. */
  arrived: () => boolean;
  /** Adds a message; the returned function removes it. */
  register: (entry: ChatThreadEntry) => () => void;
  /** Reports a message's new role, author or status. */
  update: (id: string, patch: Pick<ChatThreadEntry, "role" | "author" | "status">) => void;
};

/** Lets Chat Messages report to the thread around them. A Conversation provides it. */
export const ChatThreadContext = createContext<ChatThread | null>(null);

/** Longest stretch of text in the agent snapshot, the cap UI SDK puts on an open dialog's text. */
const AGENT_TEXT_MAX = 1500;
/** Turns from one author further apart than this start a new group. */
const GROUP_GAP_MS = 5 * 60_000;

type ChatMessagePrimitiveOptions = {
  role: ChatMessageRole;
  author: string;
  status: ChatMessageStatus;
  text?: string;
  time: string;
  onRetry?: () => unknown;
};

const clip = (text: string) => (text.length > AGENT_TEXT_MAX ? `${text.slice(0, AGENT_TEXT_MAX)}…` : text);

/** Visible text of the body: what a screen reader skips, an agent skips too. */
function readText(root: Element) {
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.nodeValue ?? "";
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as Element;
    if (
      element.getAttribute("aria-hidden") === "true" ||
      element.hasAttribute("hidden") ||
      element.hasAttribute("data-agent-hidden") ||
      element.classList.contains("sr-only")
    ) {
      return;
    }
    // Blocks and line breaks keep their words apart.
    out += " ";
    for (const child of element.childNodes) walk(child);
    out += " ";
  };
  for (const child of root.childNodes) walk(child);
  return out.replace(/\s+/g, " ").trim();
}

const chatMessagePrimitive = definePrimitive({
  name: "chat-message",
  options: {
    role: "string",
    author: "string",
    status: "string",
    text: "string",
    time: "string",
    onRetry: "action",
  },
  // Who wrote it, where it is and what it says. The time is there to tell two
  // turns of one author apart.
  controlled: ["role", "author", "status", "text", "time"],
  state: (options: ChatMessagePrimitiveOptions) => ({
    role: options.role,
    author: options.author,
    status: options.status,
    text: clip(options.text ?? ""),
    time: options.time,
    retrying: false,
    retryFailed: false,
    pending: false,
  }),
  sync: (options: ChatMessagePrimitiveOptions) => ({
    role: options.role,
    author: options.author,
    status: options.status,
    time: options.time,
    ...(options.text !== undefined ? { text: clip(options.text) } : {}),
  }),
  api: (context) => {
    let destroyed = false;
    context.onDestroy(() => {
      destroyed = true;
    });
    // A message that is sent again starts with a clean slate.
    context.onOptions((options) => {
      if (options.status !== "failed" && context.store.get().retryFailed) context.store.set({ retryFailed: false });
    });

    return {
      /** Takes the body's text when the app passes no `text`. */
      readBody: (text: string) => {
        if (context.options().text !== undefined) return;
        const next = clip(text);
        if (next !== context.store.get().text) context.store.set({ text: next });
      },
      /** Asks the app to send a failed message again. */
      retry: async () => {
        const { status, onRetry } = context.options();
        if (status !== "failed") throw new Error(`This message is ${status}; only a failed message can be retried.`);
        if (!onRetry) throw new Error("This message offers no retry.");
        if (context.store.get().retrying) return "A retry is already running.";
        context.store.set({ retrying: true, pending: true, retryFailed: false });
        let ok = true;
        try {
          ok = (await onRetry()) !== false;
        } catch {
          ok = false;
        }
        if (destroyed) return;
        context.store.set({ retrying: false, pending: false, retryFailed: !ok });
        if (!ok) throw new Error("The app did not send the message again.");
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "article",
      state: (state) => ({
        role: state.role,
        status: state.status,
        retrying: state.retrying,
        retryFailed: state.retryFailed,
      }),
      attrs: (state) => ({
        "data-role": state.role,
        "data-status": state.status,
      }),
    }),
    body: slot({
      bind: (el, part) => {
        let frame = 0;
        const read = () => {
          frame = 0;
          part.api.readBody(readText(el));
        };
        read();
        // A streamed reply changes many times a second; one read a frame is enough.
        const observer = new MutationObserver(() => {
          if (!frame) frame = requestAnimationFrame(read);
        });
        observer.observe(el, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: ["hidden", "aria-hidden"],
        });
        return () => {
          observer.disconnect();
          cancelAnimationFrame(frame);
        };
      },
    }),
    retry: slot({
      attrs: (state) => ({
        type: "button",
        "aria-busy": state.retrying ? "true" : undefined,
        "data-retrying": state.retrying ? "" : undefined,
      }),
      // The result shows on screen and is announced; the rejection is for an agent's step.
      press: ({ api, store }) => {
        if (store.get().retrying) return;
        api.retry().catch(() => {});
      },
    }),
  }),
  agent: { actions: ["retry"] },
});

function toDate(time: Date | string | number | undefined) {
  if (time === undefined || time === "") return undefined;
  const date = time instanceof Date ? time : new Date(time);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** A small ring that spins while sending, closes into a check once sent, and turns into a mark when it fails. */
function StatusMark({ status }: { status: ChatMessageStatus }) {
  const { reduced, swap } = useMotionPresets();
  const draw = reduced ? { duration: 0 } : { duration: 0.32, ease: EASE_OUT };

  if (status === "streaming") {
    return (
      <span aria-hidden="true" className="relative inline-flex size-3.5 items-center justify-center">
        <span className="absolute size-2 rounded-full bg-foreground/25 animate-ping motion-reduce:animate-none" />
        <span className="size-1.5 rounded-full bg-foreground" />
      </span>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={cn(
        "size-3.5 shrink-0 overflow-visible",
        status === "failed" ? "text-destructive" : status === "sent" ? "text-muted-foreground" : "text-foreground/70",
      )}
    >
      {/* One ring: a short arc that spins while sending, the whole circle once sent. */}
      <motion.circle
        cx="8"
        cy="8"
        r="6.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={false}
        animate={{
          pathLength: status === "sending" ? 0.28 : 1,
          opacity: status === "sent" ? 0.45 : 1,
        }}
        transition={swap}
        style={{ originX: "50%", originY: "50%" }}
        className={cn(status === "sending" && "animate-spin motion-reduce:animate-none")}
      />
      {status === "sent" ? (
        <motion.path
          d="M5.4 8.2 7.2 10l3.5-3.9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ ...draw, delay: reduced ? 0 : 0.12 }}
        />
      ) : null}
      {status === "failed" ? (
        <motion.g initial={reduced ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={swap}>
          <path d="M8 4.9v3.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="11" r="0.95" fill="currentColor" />
        </motion.g>
      ) : null}
    </svg>
  );
}

export type ChatMessageProps = Omit<ComponentProps<"div">, "children"> & {
  /** Who wrote the turn: the person (`"user"`), the assistant, or the system; an agent reads it as `role`. Default: "assistant" */
  from?: ChatMessageRole;
  /** Name shown for the author. Default: "You", "Assistant" or "System", from `labels` */
  author?: string;
  /** Picture or initials beside an assistant turn, or beside a person's turn when given. Default: the author's first letter on assistant turns */
  avatar?: ReactNode;
  /** When the turn was written; shown as a time and read by agents. */
  time?: Date | string | number;
  /** Turns `time` into the text shown. Default: the hour and minute in the page's locale */
  formatTime?: (time: Date) => string;
  /** Delivery status: `"sending"`, `"streaming"`, `"sent"` or `"failed"`. Default: "sent" */
  status?: ChatMessageStatus;
  /** Called by Retry on a failed turn; return `false`, throw or reject when it did not go through. Without it no Retry is shown. */
  onRetry?: () => unknown;
  /** Plain text of the turn for agents. Default: the visible text of the body, read as it changes */
  text?: string;
  /** Whether the turn continues the one before it from the same author, which hides its avatar and name. Default: detected from the turn before it */
  continued?: boolean;
  /** Row under the body, such as `MessageActions`. */
  actions?: ReactNode;
  /** Body of the turn: text, Markdown, `StreamingText`, tool calls, code, or anything else. */
  children?: ReactNode;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof chatMessageMessages>;
};

/**
 * One turn in an AI chat from a person, an assistant or the system, with an
 * avatar, name, time and a delivery status whose ring closes into a check once
 * sent. Consecutive turns from one author group, new turns arrive with a calm
 * rise, and a failed turn offers Retry. An agent reads the role, author,
 * status and text, and can retry a failed turn.
 */
export function ChatMessage({
  from: role = "assistant",
  author,
  avatar,
  time,
  formatTime,
  status = "sent",
  onRetry,
  text,
  continued,
  actions,
  children,
  labels,
  className,
  ref,
  ...props
}: ChatMessageProps) {
  const t = useMessages("chat-message", chatMessageMessages, labels);
  const { locale } = useLocale();
  const { reduced, panel } = useMotionPresets();
  const thread = useContext(ChatThreadContext);
  const id = useId();
  const nameId = useId();
  const timeId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const name = author ?? t(role === "user" ? "userAuthor" : role === "system" ? "systemAuthor" : "assistantAuthor");
  const date = toDate(time);
  const iso = date?.toISOString() ?? "";
  const timeText = date
    ? formatTime
      ? formatTime(date)
      : new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(date)
    : "";

  const handle = usePrimitive(chatMessagePrimitive, { role, author: name, status, text, time: iso, onRetry });

  // Turns in a thread at its first render are history; only later ones arrive.
  const [arrives] = useState(() => (thread ? thread.arrived() : true));

  const [detected, setDetected] = useState(false);
  const isContinued = role !== "system" && (continued ?? detected);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the check reads them from the element, so a change must run it again
  useLayoutEffect(() => {
    const element = rootRef.current;
    const parent = element?.parentElement;
    if (continued !== undefined || !element || !parent) return;
    const check = () => {
      const before = element.previousElementSibling as HTMLElement | null;
      const sameAuthor =
        !!before &&
        before.dataset.chatRole === element.dataset.chatRole &&
        before.dataset.chatAuthor === element.dataset.chatAuthor;
      const gap = Math.abs(Number(element.dataset.chatTime || 0) - Number(before?.dataset.chatTime || 0));
      const close = !before?.dataset.chatTime || !element.dataset.chatTime || gap <= GROUP_GAP_MS;
      setDetected(sameAuthor && close);
    };
    check();
    // Turns added or removed before this one can start or end its group.
    const observer = new MutationObserver(check);
    observer.observe(parent, { childList: true });
    return () => observer.disconnect();
  }, [continued, role, name, iso]);

  // The thread counts this turn, follows its status and announces it.
  const latest = useRef({ role, author: name, status });
  latest.current = { role, author: name, status };
  // Read through a ref: the handle can change between renders, and the turn stays registered once.
  const handleRef = useRef(handle);
  handleRef.current = handle;
  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!thread || !element) return;
    return thread.register({
      id,
      ...latest.current,
      element,
      text: () => handleRef.current.state.text,
    });
  }, [thread, id]);
  useEffect(() => {
    thread?.update(id, { role, author: name, status });
  }, [thread, id, role, name, status]);

  const isUser = role === "user";
  const isSystem = role === "system";
  const showAvatar = !isSystem && (avatar !== undefined || !isUser);
  const enter = reduced
    ? { opacity: 0 }
    : isUser
      ? { opacity: 0, y: 10, scale: 0.97 }
      : { opacity: 0, y: 8, filter: "blur(4px)" };
  const fade = { duration: 0.28, ease: EASE_OUT };
  // What grouping and the Conversation read from the element.
  const marks = {
    "data-chat-role": role,
    "data-chat-author": name,
    "data-chat-time": date ? String(date.getTime()) : undefined,
    "data-continued": isContinued ? "" : undefined,
    "data-conversation-item": "",
  };

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      ref: mergeRefs(ref, rootRef),
      "aria-labelledby": props["aria-labelledby"] ?? (timeText ? `${nameId} ${timeId}` : nameId),
      ...marks,
      className: cn("group/message w-full min-w-0", isContinued ? "pt-1" : "pt-4 first:pt-0", className),
      children: (state) => {
        const statusLabel = t(status === "streaming" ? "streaming" : status);
        const failedText = state.retryFailed ? t("retryFailed") : t("failed");
        const retryShown = status === "failed" && onRetry !== undefined;

        const header = (
          <div
            className={cn(
              "flex min-w-0 items-center gap-1.5 text-xs",
              isUser && "flex-row-reverse",
              !isContinued && "min-h-5",
            )}
          >
            {/* A continued turn keeps its name and time for screen readers only. */}
            <span id={nameId} className={cn("truncate text-[13px] font-medium text-foreground", isContinued && "sr-only")}>
              {name}
            </span>
            {timeText ? (
              <time
                id={timeId}
                dateTime={iso}
                className={cn("shrink-0 text-muted-foreground tabular-nums", isContinued && "sr-only")}
              >
                {timeText}
              </time>
            ) : null}
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 text-muted-foreground",
                // A delivered turn in a group needs no mark of its own; one on its way still shows.
                isContinued && status === "sent" && "sr-only",
                // Delivery is news only about what the person sent.
                !isUser && status === "sent" && "sr-only",
              )}
            >
              <StatusMark status={status} />
              <span className={cn(status === "sent" && "sr-only", status === "failed" && "text-destructive")}>
                {statusLabel}
              </span>
            </span>
          </div>
        );

        // The header already says "Not sent". This row holds Retry, which stays put,
        // and a note that grows away from it when a retry did not go through.
        const failure =
          status === "failed" && (retryShown || state.retryFailed) ? (
            <div className={cn("flex min-h-7 items-center gap-2 text-xs text-destructive", isUser && "flex-row-reverse")}>
              {retryShown ? <RetryPart handle={handle} label={t("retry")} /> : null}
              {state.retryFailed ? <span>{t("retryFailed")}</span> : null}
            </div>
          ) : null;

        const live = (
          <span className="sr-only" aria-live="polite">
            {status === "failed" ? failedText : ""}
          </span>
        );

        if (isSystem) {
          return (
            <motion.div
              initial={arrives ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={fade}
              className="flex items-center gap-3 py-1 text-xs text-muted-foreground"
            >
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
              <span className="sr-only" id={nameId}>
                {name}
              </span>
              <BodyPart handle={handle} className="min-w-0 max-w-[80%] text-center [overflow-wrap:anywhere]">
                {children}
              </BodyPart>
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
              {timeText ? (
                <time id={timeId} dateTime={iso} className="sr-only">
                  {timeText}
                </time>
              ) : null}
              {failure}
              {live}
            </motion.div>
          );
        }

        return (
          <motion.div
            initial={arrives ? enter : false}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={reduced ? fade : { ...panel, opacity: fade, filter: fade }}
            className={cn(
              "flex w-full min-w-0 items-start gap-3",
              isUser ? "flex-row-reverse origin-bottom-right" : "origin-bottom-left",
            )}
          >
            {showAvatar ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold",
                  avatar === undefined && cn("text-foreground", CHIP),
                  // The group's later turns keep the avatar's column but not the avatar.
                  isContinued && "invisible",
                )}
              >
                {avatar ?? Array.from(name)[0]?.toUpperCase()}
              </span>
            ) : null}
            <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", isUser && "items-end")}>
              {header}
              {isUser ? (
                <BodyPart
                  handle={handle}
                  className={cn(
                    "max-w-[85%] rounded-[20px] bg-surface-2 px-4 py-2.5 text-[14px] leading-relaxed text-pretty text-foreground [overflow-wrap:anywhere]",
                    "shadow-[inset_0_0_0_1px_rgb(9_9_11/0.035)] dark:bg-foreground/9 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]",
                    isContinued && "rounded-tr-md",
                    status === "sending" && "opacity-70",
                    "transition-opacity duration-300",
                  )}
                >
                  {children}
                </BodyPart>
              ) : (
                <BodyPart
                  handle={handle}
                  className="flex min-w-0 flex-col gap-3 text-[14px] leading-relaxed text-pretty text-foreground [overflow-wrap:anywhere]"
                >
                  {children}
                </BodyPart>
              )}
              {failure}
              {actions ? <div className={cn("flex min-w-0", isUser && "justify-end")}>{actions}</div> : null}
              {live}
            </div>
          </motion.div>
        );
      },
    },
    "div",
  );
}

type ChatMessageHandle = ReturnType<typeof usePrimitive<typeof chatMessagePrimitive>>;

function BodyPart({ handle, className, children }: { handle: ChatMessageHandle; className?: string; children: ReactNode }) {
  return usePart(handle, "body", {}, { className, children }, "div");
}

function RetryPart({ handle, label }: { handle: ChatMessageHandle; label: string }) {
  return usePart(
    handle,
    "retry",
    {},
    {
      className: cn(
        "inline-flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-full px-3 text-xs font-medium text-foreground",
        CHIP,
        "hover:border-border-strong hover:bg-surface-2",
        "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[retrying]:cursor-progress",
      ),
      children: (
        <>
          <RotateCcw
            aria-hidden="true"
            className="size-3 [animation-direction:reverse] in-data-[retrying]:animate-spin motion-reduce:animate-none"
          />
          {label}
        </>
      ),
    },
    "button",
  );
}
