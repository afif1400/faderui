"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { dropSound } from "@/lib/sounds/drop";
import { pickUpSound } from "@/lib/sounds/pick-up";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `SortableList`. */
export const sortableListMessages = {
  listLabel: "Sortable list",
  dragHandle: "Reorder",
  handleRoleDescription: "sortable item",
  moveUp: "Move up",
  moveDown: "Move down",
  pickedUp: "Picked up",
  movedTo: "moved to position",
  droppedAt: "Dropped at position",
  of: "of",
  cancelled: "Reordering cancelled.",
  keyboardInstructions: "Use arrow keys to reorder, Space or Enter to drop, Escape to cancel.",
};

/** Default item shape supported out of the box when no custom `renderItem` is provided. */
export type SortableListItemData = {
  /** Stable unique identifier for the list item. */
  id: string;
  /** Primary display title rendered when using default item rendering. */
  label: string;
  /** Optional secondary description line. */
  description?: string;
  /** Optional trailing metadata tag such as a shortcut, duration, or status. */
  meta?: string;
};

function moveArrayItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) {
    next.splice(to, 0, moved);
  }
  return next;
}

type SortablePrimitiveOptions = {
  order: string[];
  disabled: boolean;
  onOrderChange?: (nextOrder: string[]) => void;
};

const sortableListPrimitive = definePrimitive({
  name: "sortable-list",
  options: {
    order: "value",
    disabled: "boolean",
    onOrderChange: "callback",
  },
  controlled: ["order", "disabled"],
  state: (options: SortablePrimitiveOptions) => ({
    order: options.order,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: SortablePrimitiveOptions) => ({
    order: options.order,
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    // Asks for the order without writing it: the list on the page is the only
    // source of `order`, so an agent never sees a move the app did not make.
    // `false` says the page still shows another order. The agent then waits a
    // moment for a late update, and fails the step if none comes.
    const applyOrder = (nextOrder: string[]): false | undefined => {
      context.options().onOrderChange?.(nextOrder);
      const { order } = context.options();
      return nextOrder.every((id, index) => order[index] === id) ? undefined : false;
    };

    const reorder = (id: string, toIndex: number) => {
      const { order, disabled } = context.options();
      if (disabled) {
        throw new Error("Sortable list is disabled.");
      }
      const fromIndex = order.indexOf(id);
      if (fromIndex === -1) {
        throw new Error(`Unknown item "${id}". Available items: ${order.join(", ")}.`);
      }
      if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex >= order.length) {
        throw new Error(
          `Target index ${String(toIndex)} is out of range (0 to ${order.length - 1}).`,
        );
      }
      if (fromIndex === toIndex) return;
      return applyOrder(moveArrayItem(order, fromIndex, toIndex));
    };

    const moveUp = (id: string) => {
      const { order, disabled } = context.options();
      if (disabled) {
        throw new Error("Sortable list is disabled.");
      }
      const fromIndex = order.indexOf(id);
      if (fromIndex === -1) {
        throw new Error(`Unknown item "${id}". Available items: ${order.join(", ")}.`);
      }
      if (fromIndex === 0) {
        throw new Error(`Item "${id}" is already first in the list.`);
      }
      return applyOrder(moveArrayItem(order, fromIndex, fromIndex - 1));
    };

    const moveDown = (id: string) => {
      const { order, disabled } = context.options();
      if (disabled) {
        throw new Error("Sortable list is disabled.");
      }
      const fromIndex = order.indexOf(id);
      if (fromIndex === -1) {
        throw new Error(`Unknown item "${id}". Available items: ${order.join(", ")}.`);
      }
      if (fromIndex === order.length - 1) {
        throw new Error(`Item "${id}" is already last in the list.`);
      }
      return applyOrder(moveArrayItem(order, fromIndex, fromIndex + 1));
    };

    const moveToStart = (id: string) => reorder(id, 0);
    const moveToEnd = (id: string) => {
      const { order } = context.options();
      return reorder(id, Math.max(0, order.length - 1));
    };

    return { reorder, moveUp, moveDown, moveToStart, moveToEnd };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        order: state.order,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-slot": "sortable-list",
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["reorder", "moveUp", "moveDown", "moveToStart", "moveToEnd"],
  },
});

// At the list ends the button stays focusable (`aria-disabled`), so keyboard
// focus is not dropped when an item reaches the first or last position.
const STEP_BUTTON_CLASS = cn(
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-transparent text-muted-foreground transition-colors",
  "hover:border-border hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
  "disabled:pointer-events-none disabled:opacity-30",
  "aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:border-transparent aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground",
);

const { Root: SortableListRoot } = createParts(sortableListPrimitive, {
  root: "div",
});

export type SortableListProps<TItem extends { id: string } = SortableListItemData> = Omit<
  ComponentProps<"div">,
  "children"
> & {
  /** Controlled ordered list of items (each item must provide a unique `id`). */
  items?: TItem[];
  /** Initial uncontrolled list of items when `items` is omitted. */
  defaultItems?: TItem[];
  /** Callback fired with the newly ordered array whenever an item moves. */
  onReorder?: (items: TItem[]) => void;
  /** Optional accessible label accessor used for drag handles and announcements. */
  getItemLabel?: (item: TItem, index: number) => string;
  /** Optional custom renderer for each item's body content. */
  renderItem?: (item: TItem, state: { index: number; dragging: boolean; grabbed: boolean }) => ReactNode;
  /** Show compact up/down step buttons beside each row for one-tap reordering. Default: true */
  showStepButtons?: boolean;
  /** Disable pointer dragging, keyboard reordering, and agent mutations. Default: false */
  disabled?: boolean;
  /** Play synthesized pick-up and drop Web Audio sounds on drag and keyboard reorder. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof sortableListMessages>;
};

type DragSession = {
  id: string;
  pointerId: number;
  anchorY: number;
  cleanup: () => void;
};

/**
 * Pointer- and keyboard-reorderable list with Motion layout spring transitions,
 * live screen-reader announcements, opt-in `pick-up` / `drop` Web Audio sounds,
 * and UI SDK agent actions (`reorder`, `moveUp`, `moveDown`, `moveToStart`, `moveToEnd`).
 */
export function SortableList<TItem extends { id: string } = SortableListItemData>({
  items,
  defaultItems = [],
  onReorder,
  getItemLabel,
  renderItem,
  showStepButtons = true,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: SortableListProps<TItem>) {
  const t = useMessages("sortable-list", sortableListMessages, labels);
  const { reduced, layout } = useMotionPresets();
  const playPickUp = useSound(pickUpSound, { enabled: sound });
  const playDrop = useSound(dropSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });

  const [internalItems, setInternalItems] = useState<TItem[]>(defaultItems);
  const currentItems = items ?? internalItems;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [grabbedId, setGrabbedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const dragSessionRef = useRef<DragSession | null>(null);
  const preGrabOrderRef = useRef<TItem[] | null>(null);
  // The last keyboard or step-button move, until the list on the page shows it.
  const askedMoveRef = useRef<{ id: string; from: number } | null>(null);
  const itemsRef = useRef<TItem[]>(currentItems);
  itemsRef.current = currentItems;

  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const handleRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const order = useMemo(() => currentItems.map((item) => item.id), [currentItems]);

  const resolveLabel = useCallback(
    (item: TItem, index: number) => {
      if (getItemLabel) return getItemLabel(item, index);
      if ("label" in item && typeof item.label === "string") return item.label;
      return item.id;
    },
    [getItemLabel],
  );

  const commitItems = useCallback(
    (next: TItem[]) => {
      if (items === undefined) setInternalItems(next);
      onReorder?.(next);
    },
    [items, onReorder],
  );

  const handleOrderIdsChange = useCallback(
    (nextOrder: string[]) => {
      const lookup = new Map(itemsRef.current.map((item) => [item.id, item]));
      const next = nextOrder
        .map((id) => lookup.get(id))
        .filter((item): item is TItem => item !== undefined);
      if (next.length === itemsRef.current.length) {
        // Rendered at once, so the primitive can tell whether the list took the move.
        flushSync(() => commitItems(next));
      }
    },
    [commitItems],
  );

  const stepItem = useCallback(
    (id: string, delta: number) => {
      if (disabled) return;
      const list = itemsRef.current;
      const from = list.findIndex((entry) => entry.id === id);
      const to = Math.max(0, Math.min(list.length - 1, from + delta));
      if (from === -1 || from === to) return;
      const next = moveArrayItem(list, from, to);
      askedMoveRef.current = { id, from };
      commitItems(next);
      if (sound) playTick({ pitch: delta < 0 ? 1.08 : 0.94 });
    },
    [disabled, commitItems, sound, playTick],
  );

  // Announced from the order on the page, not from the request: a controlled
  // list can refuse a move, make it later, or put the item somewhere else.
  useEffect(() => {
    const move = askedMoveRef.current;
    if (!move) return;
    const index = currentItems.findIndex((entry) => entry.id === move.id);
    const item = currentItems[index];
    if (!item || index === move.from) return;
    askedMoveRef.current = null;
    setAnnouncement(
      `${resolveLabel(item, index)} ${t("movedTo")} ${index + 1} ${t("of")} ${currentItems.length}.`,
    );
  }, [currentItems, resolveLabel, t]);

  useEffect(() => {
    return () => {
      dragSessionRef.current?.cleanup();
      dragSessionRef.current = null;
    };
  }, []);

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
    item: TItem,
    index: number,
  ) => {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    dragSessionRef.current?.cleanup();
    setGrabbedId(null);
    preGrabOrderRef.current = null;
    askedMoveRef.current = null;

    const pointerId = event.pointerId;

    const onWindowPointerMove = (moveEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== moveEvent.pointerId) return;

      const list = itemsRef.current;
      const currentIndex = list.findIndex((entry) => entry.id === session.id);
      if (currentIndex === -1) return;

      const pointerY = moveEvent.clientY;
      const middleOf = (index: number) => {
        const entry = list[index];
        const rect = entry && rowRefs.current.get(entry.id)?.getBoundingClientRect();
        return rect ? { middle: rect.top + rect.height / 2, step: rect.height + 8 } : null;
      };

      // A quick flick crosses several rows between two pointer events, so go on to the row under
      // the pointer and make it one change.
      let target = currentIndex;
      let anchorY = session.anchorY;
      for (let row = middleOf(target - 1); row && pointerY < row.middle; row = middleOf(target - 1)) {
        anchorY -= row.step;
        target -= 1;
      }
      if (target === currentIndex) {
        for (let row = middleOf(target + 1); row && pointerY > row.middle; row = middleOf(target + 1)) {
          anchorY += row.step;
          target += 1;
        }
      }

      if (target === currentIndex) {
        if (!reduced) setDragOffsetY(pointerY - anchorY);
        return;
      }
      session.anchorY = anchorY;
      // Rendered at once, so the next pointer event starts from the new order.
      flushSync(() => {
        if (!reduced) setDragOffsetY(pointerY - anchorY);
        commitItems(moveArrayItem(list, currentIndex, target));
      });
      if (sound) playTick({ pitch: target < currentIndex ? 1.08 : 0.94 });
    };

    const onWindowPointerEnd = (endEvent: Event) => {
      const session = dragSessionRef.current;
      if (!session) return;
      if ("pointerId" in endEvent && (endEvent as PointerEvent).pointerId !== session.pointerId) {
        return;
      }
      session.cleanup();
      dragSessionRef.current = null;
      const list = itemsRef.current;
      const finalIndex = list.findIndex((entry) => entry.id === session.id);
      const droppedItem = finalIndex >= 0 ? list[finalIndex] : undefined;
      setDragOffsetY(0);
      setDraggingId(null);
      if (sound) playDrop();
      if (droppedItem) {
        const label = resolveLabel(droppedItem, finalIndex);
        setAnnouncement(`${label} ${t("droppedAt")} ${finalIndex + 1} ${t("of")} ${list.length}.`);
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    window.addEventListener("blur", onWindowPointerEnd);

    dragSessionRef.current = {
      id: item.id,
      pointerId,
      anchorY: event.clientY,
      cleanup: () => {
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerEnd);
        window.removeEventListener("pointercancel", onWindowPointerEnd);
        window.removeEventListener("blur", onWindowPointerEnd);
      },
    };
    setDragOffsetY(0);
    setDraggingId(item.id);
    if (sound) playPickUp();
    const label = resolveLabel(item, index);
    setAnnouncement(`${t("pickedUp")} ${label}.`);
  };

  const focusHandle = (id: string) => {
    requestAnimationFrame(() => {
      handleRefs.current.get(id)?.focus();
    });
  };

  const handleHandleKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    item: TItem,
    index: number,
  ) => {
    if (disabled) return;
    const isGrabbed = grabbedId === item.id;
    const label = resolveLabel(item, index);

    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!isGrabbed) {
        preGrabOrderRef.current = [...currentItems];
        setGrabbedId(item.id);
        if (sound) playPickUp();
        setAnnouncement(
          `${t("pickedUp")} ${label}, ${index + 1} ${t("of")} ${currentItems.length}. ${t("keyboardInstructions")}`,
        );
      } else {
        preGrabOrderRef.current = null;
        setGrabbedId(null);
        if (sound) playDrop();
        setAnnouncement(`${label} ${t("droppedAt")} ${index + 1} ${t("of")} ${currentItems.length}.`);
      }
      return;
    }

    if (isGrabbed) {
      if (event.key === "Escape") {
        event.preventDefault();
        const before = preGrabOrderRef.current;
        if (before?.some((entry, position) => entry.id !== currentItems[position]?.id)) {
          commitItems(before);
        }
        preGrabOrderRef.current = null;
        askedMoveRef.current = null;
        setGrabbedId(null);
        if (sound) playTick({ pitch: 0.86 });
        setAnnouncement(t("cancelled"));
        focusHandle(item.id);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        stepItem(item.id, -1);
        focusHandle(item.id);
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        stepItem(item.id, 1);
        focusHandle(item.id);
        return;
      }
      if (event.key === "Home") {
        event.preventDefault();
        stepItem(item.id, -index);
        focusHandle(item.id);
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        stepItem(item.id, currentItems.length - 1 - index);
        focusHandle(item.id);
        return;
      }
    } else if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      stepItem(item.id, event.key === "ArrowUp" ? -1 : 1);
      focusHandle(item.id);
    }
  };

  const resolvedLabel = ariaLabel ?? t("listLabel");

  return (
    <SortableListRoot
      {...props}
      role="group"
      aria-label={resolvedLabel}
      order={order}
      disabled={disabled}
      onOrderChange={handleOrderIdsChange}
      className={cn("flex w-full flex-col gap-2 data-[disabled]:opacity-60", className)}
    >
      <div role="status" aria-live="assertive" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      <ol aria-label={resolvedLabel} className="flex w-full flex-col gap-2">
        {currentItems.map((item, index) => {
          const isDragging = draggingId === item.id;
          const isGrabbed = grabbedId === item.id;
          const isActive = isDragging || isGrabbed;
          const label = resolveLabel(item, index);
          const defaultData = item as unknown as Partial<SortableListItemData>;

          return (
            <motion.li
              key={item.id}
              ref={(node) => {
                if (node) rowRefs.current.set(item.id, node);
                else rowRefs.current.delete(item.id);
              }}
              layout={reduced || isDragging ? false : "position"}
              animate={
                reduced
                  ? undefined
                  : {
                      y: isDragging ? dragOffsetY : 0,
                      scale: isActive ? 1.01 : 1,
                    }
              }
              transition={{
                layout,
                y: isDragging ? { duration: 0 } : layout,
                scale: layout,
              }}
              data-slot="sortable-list-item"
              data-dragging={isDragging ? "" : undefined}
              data-grabbed={isGrabbed ? "" : undefined}
              className={cn(
                "relative flex shrink-0 items-center gap-2 rounded-xl border bg-card px-2 py-2.5 text-foreground select-none sm:gap-2.5 sm:px-2.5",
                "transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--ease-fader-out)]",
                isActive
                  ? "z-20 border-foreground/35 bg-surface-2/85 shadow-[0_14px_30px_-14px_rgb(0_0_0/0.35)]"
                  : "z-0 border-border hover:border-border-strong",
              )}
            >
              <button
                ref={(node) => {
                  if (node) handleRefs.current.set(item.id, node);
                  else handleRefs.current.delete(item.id);
                }}
                type="button"
                disabled={disabled}
                aria-label={`${t("dragHandle")} ${label}`}
                aria-roledescription={t("handleRoleDescription")}
                aria-pressed={isGrabbed}
                onPointerDown={(event) => handlePointerDown(event, item, index)}
                onKeyDown={(event) => handleHandleKeyDown(event, item, index)}
                onBlur={() => {
                  if (grabbedId === item.id) {
                    setGrabbedId(null);
                    preGrabOrderRef.current = null;
                  }
                }}
                className={cn(
                  "inline-flex size-8 shrink-0 touch-none items-center justify-center rounded-full text-muted-foreground transition-colors",
                  isDragging ? "cursor-grabbing text-foreground" : "cursor-grab hover:bg-surface-2 hover:text-foreground",
                  isGrabbed && "bg-fader-accent text-fader-accent-foreground hover:bg-fader-accent hover:text-fader-accent-foreground",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "disabled:cursor-not-allowed disabled:opacity-45",
                )}
              >
                <GripVertical className="size-4" aria-hidden="true" />
              </button>

              <div className="min-w-0 flex-1">
                {renderItem ? (
                  renderItem(item, { index, dragging: isDragging, grabbed: isGrabbed })
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {defaultData.label ?? item.id}
                      </p>
                      {defaultData.description ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {defaultData.description}
                        </p>
                      ) : null}
                    </div>
                    {defaultData.meta ? (
                      <span className="hidden shrink-0 font-mono text-xs text-ink-3 tabular-nums sm:inline">
                        {defaultData.meta}
                      </span>
                    ) : null}
                  </div>
                )}
              </div>

              {showStepButtons ? (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={disabled}
                    aria-disabled={index === 0 ? true : undefined}
                    aria-label={`${t("moveUp")}: ${label}`}
                    onClick={() => stepItem(item.id, -1)}
                    className={STEP_BUTTON_CLASS}
                  >
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-disabled={index === currentItems.length - 1 ? true : undefined}
                    aria-label={`${t("moveDown")}: ${label}`}
                    onClick={() => stepItem(item.id, 1)}
                    className={STEP_BUTTON_CLASS}
                  >
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </motion.li>
          );
        })}
      </ol>
    </SortableListRoot>
  );
}
