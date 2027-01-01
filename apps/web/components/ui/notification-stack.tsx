"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Bell, ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useMemo,
  useRef,
  useState,
} from "react";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP, LIT } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { dismissSound } from "@/lib/sounds/dismiss";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `NotificationStack`. */
export const notificationStackMessages = {
  regionLabel: "Notification tray",
  heading: "Notifications",
  expand: "Expand notifications",
  collapse: "Collapse notifications",
  showAll: "Expand",
  stack: "Stack",
  clearAll: "Clear all",
  dismiss: "Dismiss notification",
  moreHidden: "more in stack",
  emptyTitle: "All caught up",
  emptyDescription: "New notifications will stack here.",
  dismissedAnnouncement: "Dismissed",
  clearedAnnouncement: "Cleared all notifications.",
};

/** Visual emphasis tone for an individual notification entry. */
export type NotificationTone = "default" | "highlight" | "muted";

/** Single notification item rendered inside `NotificationStack`. */
export type NotificationStackItem = {
  /** Stable unique identifier for the notification. */
  id: string;
  /** Concise notification headline. */
  title: string;
  /** Supporting message body displayed below the title. */
  description?: string;
  /** Relative timestamp or short metadata label (e.g. `"2m ago"`). */
  timestamp?: string;
  /** Optional leading icon replacing the default monochrome status indicator. */
  icon?: ReactNode;
  /** Optional visual tone controlling the leading indicator dot. Default: "default" */
  tone?: NotificationTone;
};

type NotificationStackPrimitiveOptions = {
  expanded: boolean;
  notificationIds: string[];
  disabled: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  onDismiss?: (id: string) => void;
  onClearAll?: () => void;
};

const notificationStackPrimitive = definePrimitive({
  name: "notification-stack",
  options: {
    expanded: "boolean",
    notificationIds: "value",
    disabled: "boolean",
    onExpandedChange: "callback",
    onDismiss: "action",
    onClearAll: "action",
  },
  controlled: ["expanded", "notificationIds", "disabled"],
  state: (options: NotificationStackPrimitiveOptions) => ({
    expanded: Boolean(options.expanded),
    notificationIds: options.notificationIds,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: NotificationStackPrimitiveOptions) => ({
    expanded: Boolean(options.expanded),
    notificationIds: options.notificationIds,
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    const expand = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Notification stack is disabled.");
      }
      if (opts.notificationIds.length === 0) {
        throw new Error("Notification stack is empty.");
      }
      context.store.set({ expanded: true });
      opts.onExpandedChange?.(true);
    };

    const collapse = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Notification stack is disabled.");
      }
      context.store.set({ expanded: false });
      opts.onExpandedChange?.(false);
    };

    const toggle = () => {
      const opts = context.options();
      if (opts.expanded) collapse();
      else expand();
    };

    const dismiss = (id: string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Notification stack is disabled.");
      }
      if (!opts.notificationIds.includes(id)) {
        throw new Error(
          `Unknown notification "${id}". Available notifications: ${opts.notificationIds.join(", ")}.`,
        );
      }
      const next = opts.notificationIds.filter((item) => item !== id);
      context.store.set({
        notificationIds: next,
        expanded: next.length === 0 ? false : opts.expanded,
      });
      opts.onDismiss?.(id);
    };

    const clearAll = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Notification stack is disabled.");
      }
      if (opts.notificationIds.length === 0) {
        throw new Error("Notification stack is already empty.");
      }
      context.store.set({ notificationIds: [], expanded: false });
      opts.onClearAll?.();
    };

    return { expand, collapse, toggle, dismiss, clearAll };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        expanded: state.expanded,
        notificationIds: state.notificationIds,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-slot": "notification-stack",
        "data-expanded": state.expanded ? "" : undefined,
        "data-empty": state.notificationIds.length === 0 ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["expand", "collapse", "toggle", "dismiss", "clearAll"],
  },
});

const { Root: NotificationStackRoot } = createParts(notificationStackPrimitive, {
  root: "section",
});

export type NotificationStackProps = Omit<ComponentProps<"section">, "children"> & {
  /** Controlled ordered list of notifications (newest first). */
  notifications?: NotificationStackItem[];
  /** Initial uncontrolled notifications when `notifications` is omitted. */
  defaultNotifications?: NotificationStackItem[];
  /** Callback fired when a single notification is dismissed by ID. */
  onDismiss?: (id: string) => void;
  /** Callback fired when all notifications are cleared at once. */
  onClearAll?: () => void;
  /** Controlled expanded state fanning cards out into a vertical list. */
  expanded?: boolean;
  /** Initial uncontrolled expanded state. Default: false */
  defaultExpanded?: boolean;
  /** Callback fired whenever the stack expands or collapses. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Maximum number of cards visually layered while collapsed. Default: 3 */
  maxStacked?: number;
  /** Optional custom empty state node rendered when no notifications remain. */
  emptyState?: ReactNode;
  /** Disable expanding, collapsing, dismissing, and clearing notifications. Default: false */
  disabled?: boolean;
  /** Play synthesized tick and dismiss Web Audio feedback on fan-out and removal. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof notificationStackMessages>;
};

const STACK_OFFSET_PX = 10;
const STACK_SCALE_STEP = 0.045;

/**
 * Expandable stacked notification tray with spring fan-out transitions,
 * single-item dismissal, clear-all action, keyboard Escape collapse,
 * opt-in sound, and UI SDK agent actions (`expand`, `collapse`, `toggle`, `dismiss`, `clearAll`).
 */
export function NotificationStack({
  notifications,
  defaultNotifications = [],
  onDismiss,
  onClearAll,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  maxStacked = 3,
  emptyState,
  disabled = false,
  sound = false,
  labels,
  className,
  onKeyDown,
  "aria-label": ariaLabel,
  ...props
}: NotificationStackProps) {
  const t = useMessages("notification-stack", notificationStackMessages, labels);
  const { reduced, layout, swap } = useMotionPresets();
  const playTick = useSound(tickSound, { enabled: sound });
  const playDismiss = useSound(dismissSound, { enabled: sound });

  const [internalItems, setInternalItems] = useState<NotificationStackItem[]>(defaultNotifications);
  const items = notifications ?? internalItems;

  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isExpanded = items.length > 0 && (expanded !== undefined ? expanded : internalExpanded);

  const [announcement, setAnnouncement] = useState("");

  const headingRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Several controls unmount when used (a dismissed card, "+N more", Clear all).
  // When one of them held focus, move focus to the nearest control that remains,
  // so keyboard and screen reader users are not dropped back to the page top.
  // Agent-driven changes never held focus here, so they do not move it.
  const hasFocusWithin = () => {
    const activeElement = document.activeElement;
    return (
      activeElement instanceof HTMLElement &&
      (listRef.current?.contains(activeElement) ||
        headingRef.current?.parentElement?.contains(activeElement)) === true
    );
  };

  const moveFocus = (pick: () => HTMLElement | null | undefined) => {
    if (!hasFocusWithin()) return;
    requestAnimationFrame(() => {
      (pick() ?? headingRef.current)?.focus();
    });
  };

  const dismissButtonFor = (id: string | undefined) => {
    if (id === undefined) return null;
    const cards = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-notification-id]") ?? [],
    );
    const card = cards.find((entry) => entry.getAttribute("data-notification-id") === id);
    return card?.querySelector<HTMLElement>("[data-notification-dismiss]") ?? null;
  };

  const notificationIds = useMemo(() => items.map((item) => item.id), [items]);
  const visibleCollapsedCount = Math.min(items.length, Math.max(1, maxStacked));
  const stackedPaddingBottom =
    !isExpanded && visibleCollapsedCount > 1
      ? (visibleCollapsedCount - 1) * STACK_OFFSET_PX
      : 0;

  const commitExpanded = (next: boolean) => {
    if (disabled) return;
    if (expanded === undefined) setInternalExpanded(next);
    onExpandedChange?.(next);
    if (sound) playTick({ pitch: next ? 1.08 : 0.92 });
    // Expanding unmounts "+N more"; collapsing unmounts every card but the front one.
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement && listRef.current?.contains(activeElement)) {
      const cardId = activeElement
        .closest("[data-notification-id]")
        ?.getAttribute("data-notification-id");
      const unmounts = next
        ? activeElement.hasAttribute("data-notification-more")
        : cardId !== items[0]?.id;
      if (unmounts) moveFocus(() => toggleRef.current);
    }
  };

  const handleDismiss = (id: string) => {
    if (disabled) return;
    const removedIndex = items.findIndex((item) => item.id === id);
    const removed = items[removedIndex];
    const neighbour = items[removedIndex + 1] ?? items[removedIndex - 1];
    if (document.activeElement === dismissButtonFor(id)) {
      moveFocus(() => dismissButtonFor(neighbour?.id));
    }
    if (notifications === undefined) {
      setInternalItems((prev) => prev.filter((item) => item.id !== id));
    }
    onDismiss?.(id);
    if (items.length <= 1) {
      if (expanded === undefined) setInternalExpanded(false);
      if (isExpanded) onExpandedChange?.(false);
    }
    if (sound) playDismiss({ pitch: 1.04 });
    if (removed) {
      setAnnouncement(`${t("dismissedAnnouncement")} ${removed.title}.`);
    }
  };

  const handleClearAll = () => {
    if (disabled || items.length === 0) return;
    moveFocus(() => headingRef.current);
    if (notifications === undefined) {
      setInternalItems([]);
    }
    if (expanded === undefined) {
      setInternalExpanded(false);
    }
    onClearAll?.();
    if (isExpanded) onExpandedChange?.(false);
    if (sound) playDismiss({ pitch: 0.88 });
    setAnnouncement(t("clearedAnnouncement"));
  };

  const handleTrayKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && isExpanded && !disabled) {
      event.preventDefault();
      commitExpanded(false);
    }
  };

  const resolvedLabel = ariaLabel ?? t("regionLabel");

  return (
    <NotificationStackRoot
      {...props}
      aria-label={resolvedLabel}
      expanded={isExpanded}
      notificationIds={notificationIds}
      disabled={disabled}
      onExpandedChange={commitExpanded}
      onDismiss={handleDismiss}
      onClearAll={handleClearAll}
      onKeyDown={handleTrayKeyDown}
      className={cn(
        "flex w-full max-w-md flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 text-foreground shadow-xs sm:p-4",
        "data-[disabled]:opacity-60",
        className,
      )}
    >
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div
          ref={headingRef}
          tabIndex={-1}
          className="flex min-w-0 items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-2"
        >
          <Bell
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <span className="truncate text-sm font-semibold tracking-tight text-foreground">
            {t("heading")}
          </span>
          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 px-1.5 font-mono text-xs font-medium text-foreground tabular-nums">
            {items.length}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {items.length > 1 ? (
            <button
              ref={toggleRef}
              type="button"
              disabled={disabled}
              aria-expanded={isExpanded}
              aria-label={isExpanded ? t("collapse") : t("expand")}
              onClick={() => commitExpanded(!isExpanded)}
              className={cn(
                // Tighter padding below `sm`: with the full 14 px the heading is cut off at 390 px wide.
                "inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-foreground sm:px-3.5",
                CHIP,
                "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                "disabled:pointer-events-none disabled:opacity-45",
              )}
            >
              <span>{isExpanded ? t("stack") : t("showAll")}</span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                  isExpanded && "rotate-180",
                )}
              />
            </button>
          ) : null}

          {items.length > 0 ? (
            <button
              type="button"
              disabled={disabled}
              onClick={handleClearAll}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center rounded-full border border-transparent px-2.5 text-xs font-medium text-muted-foreground sm:px-3.5",
                "transition-[background-color,color,scale] duration-150 ease-[var(--ease-fader-out)]",
                "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                "disabled:pointer-events-none disabled:opacity-45",
              )}
            >
              {t("clearAll")}
            </button>
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <motion.div
          key="empty"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={swap}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-surface-2/35 px-4 py-8 text-center"
        >
          {emptyState ?? (
            <>
              <p className="text-sm font-medium text-foreground">{t("emptyTitle")}</p>
              <p className="text-xs text-muted-foreground">{t("emptyDescription")}</p>
            </>
          )}
        </motion.div>
      ) : (
        <div
          ref={listRef}
          style={{ marginBottom: stackedPaddingBottom }}
          className={cn("relative w-full", isExpanded ? "flex flex-col gap-2" : "block")}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((item, index) => {
              const isFront = index === 0;
              const isHiddenBehind = !isExpanded && index >= visibleCollapsedCount;
              const stackDepth = Math.min(index, visibleCollapsedCount - 1);
              const collapsedOpacity = isHiddenBehind ? 0 : Math.max(0.55, 1 - stackDepth * 0.22);

              if (isHiddenBehind) return null;

              const card = (
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 inline-flex shrink-0 items-center justify-center"
                  >
                    {item.icon ?? (
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          item.tone === "highlight"
                            ? "bg-fader-accent"
                            : item.tone === "muted"
                              ? "border border-border-strong bg-transparent"
                              : "bg-foreground/75",
                        )}
                      />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium leading-snug text-foreground">
                        {item.title}
                      </p>
                      {item.timestamp ? (
                        <span className="shrink-0 font-mono text-[11px] text-ink-3 tabular-nums">
                          {item.timestamp}
                        </span>
                      ) : null}
                    </div>
                    {item.description ? (
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    ) : null}
                    {!isExpanded && isFront && items.length > 1 ? (
                      <button
                        type="button"
                        disabled={disabled}
                        data-notification-more=""
                        onClick={() => commitExpanded(true)}
                        className={`mt-2 inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-surface-2/75 px-3.5 font-mono text-xs text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 ${LIT}`}
                      >
                        +{items.length - 1} {t("moreHidden")}
                      </button>
                    ) : null}
                  </div>

                  {isExpanded || isFront ? (
                    <button
                      type="button"
                      disabled={disabled}
                      data-notification-dismiss=""
                      aria-label={`${t("dismiss")}: ${item.title}`}
                      onClick={() => handleDismiss(item.id)}
                      className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              );

              return (
                <motion.article
                  key={item.id}
                  layout={!reduced}
                  aria-hidden={!isExpanded && !isFront ? true : undefined}
                  data-slot="notification-stack-item"
                  data-notification-id={item.id}
                  data-stacked={!isExpanded && !isFront ? "" : undefined}
                  initial={
                    reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }
                  }
                  animate={
                    isExpanded
                      ? {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                        }
                      : {
                          opacity: collapsedOpacity,
                          y: reduced ? 0 : stackDepth * STACK_OFFSET_PX,
                          scale: reduced ? 1 : 1 - stackDepth * STACK_SCALE_STEP,
                        }
                  }
                  exit={
                    reduced
                      ? { opacity: 0, transition: { duration: 0.1 } }
                      : {
                          opacity: 0,
                          x: 18,
                          scale: 0.96,
                          transition: { duration: 0.16, ease: EASE_OUT },
                        }
                  }
                  transition={layout}
                  style={{
                    zIndex: items.length - index,
                    transformOrigin: "50% 100%",
                  }}
                  className={cn(
                    "shrink-0 rounded-xl border border-border bg-background px-3 py-3 shadow-xs sm:px-3.5",
                    !isExpanded && !isFront && "pointer-events-none absolute inset-0 overflow-hidden bg-surface-2/85 select-none",
                    !isExpanded && isFront && "relative",
                    isExpanded && "relative",
                  )}
                >
                  {card}
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </NotificationStackRoot>
  );
}
