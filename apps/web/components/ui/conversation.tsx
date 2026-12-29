"use client";

import { definePrimitive } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { type ChatThread, ChatThreadContext, type ChatThreadEntry } from "@/components/ui/chat-message";
import { EASE_OUT, SPRING_PANEL } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for Conversation. */
export const conversationMessages = {
  label: "Conversation",
  writing: "{author} is writing",
  said: "{author}: {text}",
  jumpToLatest: "Jump to latest",
  jumpWithNew: "Jump to latest, {count} new",
  newLabel: "new",
};

/** What a Conversation reports when its reading position changes. */
export type ConversationScrollState = {
  /** Whether the newest message is in view. */
  atEnd: boolean;
  /** Messages that arrived below while the person read further up. */
  unreadCount: number;
};

type ConversationPrimitiveOptions = {
  messageCount: number;
  atEnd: boolean;
  unreadCount: number;
  streaming: boolean;
  jump?: (smooth: boolean) => Promise<boolean>;
};

const conversationPrimitive = definePrimitive({
  name: "conversation",
  options: {
    messageCount: "number",
    atEnd: "boolean",
    unreadCount: "number",
    streaming: "boolean",
    jump: "action",
  },
  controlled: ["messageCount", "atEnd", "unreadCount"],
  state: (options: ConversationPrimitiveOptions) => ({
    messageCount: options.messageCount ?? 0,
    atEnd: options.atEnd ?? true,
    unreadCount: options.unreadCount ?? 0,
    streaming: Boolean(options.streaming),
    pending: false,
  }),
  sync: (options: ConversationPrimitiveOptions) => ({
    messageCount: options.messageCount ?? 0,
    atEnd: options.atEnd ?? true,
    unreadCount: options.unreadCount ?? 0,
    streaming: Boolean(options.streaming),
  }),
  api: (context) => {
    let destroyed = false;
    context.onDestroy(() => {
      destroyed = true;
    });
    return {
      /** Scrolls to the newest message and follows it again. */
      jumpToEnd: async (event?: Event) => {
        const jump = context.options().jump;
        if (!jump) throw new Error("The conversation is not on the page.");
        // Marked busy, so an agent's step waits for the view to arrive.
        context.store.set({ pending: true });
        let reached = false;
        try {
          // A person's jump glides; an agent's lands at once.
          reached = await jump(event !== undefined);
        } finally {
          if (!destroyed) context.store.set({ pending: false });
        }
        if (!reached) throw new Error("The conversation did not reach the latest message.");
        return true;
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "log",
      state: (state) => ({ atEnd: state.atEnd, streaming: state.streaming }),
      attrs: (state) => ({
        "aria-busy": state.streaming ? "true" : undefined,
        "data-at-end": state.atEnd ? "" : undefined,
      }),
    }),
    jump: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => {
        api.jumpToEnd(event).catch(() => {});
      },
    }),
  }),
  agent: {
    actions: ["jumpToEnd"],
  },
});

const ITEM = "[data-conversation-item]";
const SPEECH_LIMIT = 400;
/** How far messages fade out under an edge that has more behind it, in pixels. */
const FADE = 28;

/** Pixels between the bottom of the view and the bottom of the content. */
const distance = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight;

/** Carries the pill in and out; it stops taking presses the moment it starts to leave. */
function PillMotion({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const present = useIsPresent();
  return (
    <motion.div
      inert={!present}
      className="pointer-events-auto"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96, filter: "blur(3px)" }}
      transition={reduced ? { duration: 0.15, ease: EASE_OUT } : SPRING_PANEL}
    >
      {children}
    </motion.div>
  );
}

export type ConversationProps = Omit<ComponentProps<"div">, "children"> & {
  /** The messages, oldest first, usually `ChatMessage`s. Anything else, like a Load earlier button, can sit between them. */
  children?: ReactNode;
  /** Distance from the bottom, in pixels, that still counts as at the newest message. Default: 32 */
  threshold?: number;
  /** Announce finished replies and who is writing to screen readers, instead of every streamed word. Default: true */
  announce?: boolean;
  /** Called when the newest message comes into or leaves view, or the unread count changes. */
  onScrollStateChange?: (state: ConversationScrollState) => void;
  /** Class names for the scrolling area that holds the messages. */
  viewportClassName?: string;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof conversationMessages>;
};

/**
 * The scrolling column of a chat. It follows the newest message while a reply
 * streams, lets go the moment the person scrolls up, keeps their place when older
 * messages load above, and offers a Jump to latest pill that counts what arrived
 * meanwhile. Screen readers hear finished replies, not every streamed word. An
 * agent reads the message count, whether the newest message is in view and how
 * many are unread, and can jump to the end.
 */
export function Conversation({
  children,
  threshold = 32,
  announce = true,
  onScrollStateChange,
  viewportClassName,
  labels,
  className,
  ...props
}: ConversationProps) {
  const t = useMessages("conversation", conversationMessages, labels);
  const { reduced } = useMotionPresets();
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const [count, setCount] = useState(0);
  const [streaming, setStreaming] = useState(false);
  const [scroll, setScroll] = useState<ConversationScrollState>({ atEnd: true, unreadCount: 0 });
  const [said, setSaid] = useState("");

  const mounted = useRef(false);
  /** Following the newest message: content growth keeps the view pinned to the bottom. */
  const stuck = useRef(true);
  /** A finger or the scrollbar is holding the view, so growth must not pull it down. */
  const held = useRef(false);
  const last = useRef({ top: 0, height: 0 });
  const anchor = useRef<{ el: Element; offset: number } | null>(null);
  const entries = useRef(new Map<string, ChatThreadEntry>());
  const unread = useRef(new Set<string>());
  const seen = useRef(new Set<string>());
  const frames = useRef(new Set<number>());
  const latest = useRef({ t, announce, threshold, reduced, onScrollStateChange });
  latest.current = { t, announce, threshold, reduced, onScrollStateChange };

  const later = useCallback((run: () => void) => {
    const id = requestAnimationFrame(() => {
      frames.current.delete(id);
      run();
    });
    frames.current.add(id);
  }, []);
  useEffect(() => {
    mounted.current = true;
    const pending = frames.current;
    return () => {
      for (const id of pending) cancelAnimationFrame(id);
      pending.clear();
    };
  }, []);

  // The first message still in view, and where it sits, so a change above it can be undone.
  const saveAnchor = useCallback(() => {
    const el = viewport.current;
    if (!el || !content.current) return;
    const top = el.getBoundingClientRect().top;
    for (const item of content.current.querySelectorAll(ITEM)) {
      const rect = item.getBoundingClientRect();
      if (rect.bottom > top) {
        anchor.current = { el: item, offset: rect.top - top };
        return;
      }
    }
    anchor.current = null;
  }, []);

  const measure = useCallback(() => {
    const el = viewport.current;
    if (!el) return;
    // The edges soften by as much as there is to scroll to, so nothing pops in, and never by more than a third of a short view.
    const most = Math.min(FADE, Math.floor(el.clientHeight / 3));
    const fade = (name: string, hidden: number) => {
      const next = `${Math.min(most, Math.max(0, hidden))}px`;
      if (el.style.getPropertyValue(name) !== next) el.style.setProperty(name, next);
    };
    fade("--fade-start", el.scrollTop);
    fade("--fade-end", distance(el));
    const atEnd = distance(el) <= latest.current.threshold;
    if (atEnd) unread.current.clear();
    else if (unread.current.size) {
      // A message counts as read once its top has come into view.
      const bottom = el.getBoundingClientRect().bottom;
      for (const id of unread.current) {
        const entry = entries.current.get(id);
        if (!entry || entry.element.getBoundingClientRect().top < bottom - 16) unread.current.delete(id);
      }
    }
    const next = { atEnd, unreadCount: unread.current.size };
    setScroll((current) =>
      current.atEnd === next.atEnd && current.unreadCount === next.unreadCount ? current : next,
    );
  }, []);

  const pin = useCallback(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    last.current = { top: el.scrollTop, height: el.scrollHeight };
  }, []);

  // Growth below keeps the view pinned while following; otherwise the message in view stays put.
  const settle = useCallback(() => {
    const el = viewport.current;
    if (!el) return;
    if (stuck.current && !held.current) pin();
    else if (anchor.current?.el.isConnected) {
      const offset = anchor.current.el.getBoundingClientRect().top - el.getBoundingClientRect().top;
      const shift = offset - anchor.current.offset;
      if (Math.abs(shift) > 0.5) el.scrollTop += shift;
      last.current = { top: el.scrollTop, height: el.scrollHeight };
    }
    saveAnchor();
    measure();
  }, [measure, pin, saveAnchor]);

  const say = useCallback((text: string) => {
    if (!latest.current.announce || !text) return;
    // Clear first, so the same sentence twice is still spoken.
    setSaid("");
    later(() => setSaid(text));
  }, [later]);

  const sayDone = useCallback(
    (entry: ChatThreadEntry) => {
      // The message reads its text a frame after it changes.
      later(() =>
        later(() => {
          const text = entry.text().replace(/\s+/g, " ").trim();
          if (!text) return;
          const clipped = text.length > SPEECH_LIMIT ? `${text.slice(0, SPEECH_LIMIT - 1)}…` : text;
          say(latest.current.t("said", { author: entry.author, text: clipped }));
        }),
      );
    },
    [later, say],
  );

  const recount = useCallback(() => {
    setCount(entries.current.size);
    setStreaming([...entries.current.values()].some((entry) => entry.status === "streaming"));
  }, []);

  const thread = useMemo<ChatThread>(
    () => ({
      arrived: () => mounted.current,
      register: (entry) => {
        const record = { ...entry };
        entries.current.set(entry.id, record);
        // A message that registers again, like a remount in development, has not arrived.
        const fresh = !seen.current.has(entry.id);
        seen.current.add(entry.id);
        if (mounted.current && fresh) {
          const items = content.current?.querySelectorAll(ITEM);
          const appended = !!items && items[items.length - 1] === entry.element;
          if (appended && entry.role === "user") {
            // The person's own message brings them back to the newest.
            stuck.current = true;
            held.current = false;
            pin();
          } else if (appended && !stuck.current) {
            unread.current.add(entry.id);
          }
          if (appended && entry.role !== "user") {
            if (entry.status === "streaming") say(latest.current.t("writing", { author: entry.author }));
            else if (entry.status === "sent") sayDone(record);
          }
        }
        recount();
        later(settle);
        return () => {
          entries.current.delete(entry.id);
          recount();
          later(() => {
            // Still gone a frame later, so not a remount: it is no longer unread either.
            if (!entries.current.has(entry.id)) unread.current.delete(entry.id);
            settle();
          });
        };
      },
      update: (id, patch) => {
        const record = entries.current.get(id);
        if (!record) return;
        const before = record.status;
        Object.assign(record, patch);
        if (before === "streaming" && patch.status === "sent" && record.role !== "user") sayDone(record);
        if (before !== "streaming" && patch.status === "streaming" && record.role !== "user") {
          say(latest.current.t("writing", { author: record.author }));
        }
        recount();
      },
    }),
    [later, pin, recount, say, sayDone, settle],
  );

  // Opens at the newest message.
  useLayoutEffect(() => {
    pin();
    saveAnchor();
  }, [pin, saveAnchor]);

  useEffect(() => {
    const el = viewport.current;
    const inner = content.current;
    if (!el || !inner) return;

    const onScroll = () => {
      const { top, height } = last.current;
      const now = el.scrollTop;
      // Moving up while the content kept its height is the person scrolling, not the content shrinking.
      if (now < top - 1 && el.scrollHeight === height) stuck.current = false;
      if (distance(el) <= latest.current.threshold && !held.current) stuck.current = true;
      last.current = { top: now, height: el.scrollHeight };
      saveAnchor();
      measure();
    };
    const onWheel = (event: WheelEvent) => {
      // A chat that still fits its box has nowhere to go, so it keeps following.
      if (event.deltaY < 0 && el.scrollTop > 0) stuck.current = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (["ArrowUp", "PageUp", "Home"].includes(event.key) || (event.key === " " && event.shiftKey)) stuck.current = false;
    };
    let heldTop = 0;
    const hold = (event: Event) => {
      // A press on the bar itself, or a finger on the list, holds the view where it is.
      if (event.type !== "touchstart" && event.target !== el) return;
      held.current = true;
      heldTop = el.scrollTop;
    };
    const release = () => {
      if (!held.current) return;
      held.current = false;
      if (distance(el) <= latest.current.threshold) stuck.current = true;
      else if (el.scrollTop < heldTop - 1) stuck.current = false;
      // A tap that moved nothing goes back to following whatever arrived under it.
      settle();
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("keydown", onKey);
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("pointerdown", hold);
    window.addEventListener("touchend", release, { passive: true });
    window.addEventListener("touchcancel", release, { passive: true });
    window.addEventListener("pointerup", release);
    const observer = new ResizeObserver(() => settle());
    observer.observe(inner);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("pointerdown", hold);
      window.removeEventListener("touchend", release);
      window.removeEventListener("touchcancel", release);
      window.removeEventListener("pointerup", release);
      observer.disconnect();
    };
  }, [measure, saveAnchor, settle]);

  // Tell the app when the reading position changes.
  const reported = useRef(scroll);
  useEffect(() => {
    if (reported.current === scroll) return;
    reported.current = scroll;
    latest.current.onScrollStateChange?.(scroll);
  }, [scroll]);

  const jump = useCallback(
    (smooth: boolean) =>
      new Promise<boolean>((resolve) => {
        const el = viewport.current;
        if (!el?.isConnected) {
          resolve(false);
          return;
        }
        stuck.current = true;
        held.current = false;
        const target = el.scrollHeight - el.clientHeight;
        if (smooth && !latest.current.reduced) el.scrollTo({ top: target, behavior: "smooth" });
        else pin();
        const started = performance.now();
        const check = () => {
          if (!el.isConnected) return resolve(false);
          if (distance(el) <= latest.current.threshold) {
            unread.current.clear();
            measure();
            return resolve(true);
          }
          if (performance.now() - started > 1500) return resolve(false);
          later(check);
        };
        check();
      }),
    [later, measure, pin],
  );

  const handle = usePrimitive(conversationPrimitive, {
    messageCount: count,
    atEnd: scroll.atEnd,
    unreadCount: scroll.unreadCount,
    streaming,
    jump,
  });

  const viewportPart = usePart(
    handle,
    "root",
    {},
    {
      ref: viewport,
      tabIndex: 0,
      "aria-label": props["aria-label"] ?? t("label"),
      // The log is read by the announcer below, so streamed words are not read one by one.
      "aria-live": "off",
      className: cn(
        "h-full min-h-0 overflow-y-auto overscroll-contain outline-none [overflow-anchor:none]",
        "[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%-var(--fade-end,0px)),transparent)] has-focus-visible:[mask-image:none] focus-visible:[mask-image:none] forced-colors:[mask-image:none]",
        "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
        viewportClassName,
      ),
      children: (
        <div ref={content} className="flex min-w-0 flex-col gap-6 px-4 py-5 sm:px-6">
          {children}
        </div>
      ),
    },
    "div",
  );

  const pill = usePart(
    handle,
    "jump",
    {},
    {
      "aria-label": scroll.unreadCount ? t("jumpWithNew", { count: scroll.unreadCount }) : undefined,
      className: cn(
        "inline-flex h-9 cursor-pointer select-none items-center gap-2 rounded-full pr-4 pl-3 text-sm font-medium text-foreground",
        CHIP,
        "hover:border-border-strong hover:bg-surface-2",
        "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      ),
      children: (
        <>
          <ArrowDown aria-hidden="true" className="size-4 text-muted-foreground" />
          {scroll.unreadCount ? (
            <span aria-hidden="true" className="inline-flex items-center gap-1">
              <RollingCounter value={scroll.unreadCount} size="sm" className="font-medium" />
              <span>{t("newLabel")}</span>
            </span>
          ) : (
            <span>{t("jumpToLatest")}</span>
          )}
        </>
      ),
    },
    "button",
  );

  const { "aria-label": _label, ...rest } = props;

  return (
    <ChatThreadContext.Provider value={thread}>
      <div {...rest} data-slot="conversation" className={cn("relative flex min-h-0 flex-col", className)}>
        {viewportPart}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <AnimatePresence initial={false}>
            {scroll.atEnd ? null : (
              <PillMotion key="jump" reduced={reduced}>
                {pill}
              </PillMotion>
            )}
          </AnimatePresence>
        </div>
        <span className="sr-only" aria-live="polite">
          {said}
        </span>
      </div>
    </ChatThreadContext.Provider>
  );
}
