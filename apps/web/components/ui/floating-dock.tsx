"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import {
  MotionConfigContext,
  type MotionValue,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipShortcut,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SPRING_MOUSE } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `FloatingDock`. */
export const floatingDockMessages = {
  dockLabel: "Action dock",
};

/** Single action item rendered inside `FloatingDock`. */
export type FloatingDockItem = {
  /** Stable unique identifier for the dock item. */
  id: string;
  /** Accessible name and tooltip label displayed on hover or focus. */
  label: string;
  /** Icon node rendered inside the dock button. */
  icon: ReactNode;
  /** Optional keyboard shortcut hint displayed inside the tooltip (e.g. `"⌘K"`). */
  shortcut?: string;
  /** Optional click callback invoked when this item is activated. */
  onSelect?: () => void;
  /** Prevent activating or focusing this item. Default: false */
  disabled?: boolean;
};

type FloatingDockPrimitiveOptions = {
  activeId: string | null;
  itemIds: string[];
  disabledIds: string[];
  disabled: boolean;
  onSelectItem?: (id: string) => void;
};

const floatingDockPrimitive = definePrimitive({
  name: "floating-dock",
  options: {
    activeId: "string",
    itemIds: "value",
    disabledIds: "value",
    disabled: "boolean",
    onSelectItem: "action",
  },
  controlled: ["activeId", "disabled"],
  state: (options: FloatingDockPrimitiveOptions) => ({
    activeId: options.activeId,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: FloatingDockPrimitiveOptions) => ({
    activeId: options.activeId,
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    const select = (id: string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Floating dock is disabled.");
      }
      if (!opts.itemIds.includes(id)) {
        throw new Error(`Unknown dock item "${id}". Available items: ${opts.itemIds.join(", ")}.`);
      }
      if (opts.disabledIds.includes(id)) {
        throw new Error(`Dock item "${id}" is disabled.`);
      }
      context.store.set({ activeId: id });
      opts.onSelectItem?.(id);
    };

    const step = (delta: 1 | -1) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Floating dock is disabled.");
      }
      const enabled = opts.itemIds.filter((id) => !opts.disabledIds.includes(id));
      if (enabled.length === 0) {
        throw new Error("No enabled items in floating dock.");
      }
      const currentIdx = opts.activeId ? enabled.indexOf(opts.activeId) : -1;
      const nextIdx =
        currentIdx === -1
          ? delta > 0
            ? 0
            : enabled.length - 1
          : (currentIdx + delta + enabled.length) % enabled.length;
      const target = enabled[nextIdx];
      if (target) select(target);
    };

    return {
      select,
      trigger: select,
      next: () => step(1),
      previous: () => step(-1),
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        activeId: state.activeId,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-slot": "floating-dock",
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["select", "trigger", "next", "previous"],
  },
});

const { Root: FloatingDockRoot } = createParts(floatingDockPrimitive, {
  root: "div",
});

export type FloatingDockProps = Omit<ComponentProps<"div">, "children"> & {
  /** Action items rendered across the floating dock bar. */
  items: FloatingDockItem[];
  /** Controlled active item ID showing the subtle indicator dot below the icon. */
  activeId?: string | null;
  /** Initial uncontrolled active item ID. Default: null */
  defaultActiveId?: string | null;
  /** Callback fired whenever an item is clicked, activated via keyboard, or triggered by an agent. */
  onActiveChange?: (id: string) => void;
  /** Peak scale factor reached directly under the pointer on hover-capable motion-safe devices. Default: 1.28 */
  magnification?: number;
  /** Horizontal influence radius in pixels for pointer magnification. Default: 120 */
  distance?: number;
  /** Tooltip open delay in milliseconds. Default: 100 */
  tooltipDelay?: number;
  /** Disable all dock buttons and hover magnification. Default: false */
  disabled?: boolean;
  /** Play subtle tactile Web Audio feedback when activating or stepping items. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof floatingDockMessages>;
};

type DockItemSlotProps = {
  item: FloatingDockItem;
  isActive: boolean;
  isDisabled: boolean;
  tabIndex: number;
  mouseX: MotionValue<number>;
  magnifyEnabled: boolean;
  magnification: number;
  distance: number;
  reduced: boolean;
  layoutTransition: ReturnType<typeof useMotionPresets>["layout"];
  indicatorGroupId: string;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onFocus: () => void;
  onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void;
  onActivate: () => void;
};

function DockItemSlot({
  item,
  isActive,
  isDisabled,
  tabIndex,
  mouseX,
  magnifyEnabled,
  magnification,
  distance,
  reduced,
  layoutTransition,
  indicatorGroupId,
  buttonRef,
  onFocus,
  onKeyDown,
  onActivate,
}: DockItemSlotProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const deltaX = useTransform(mouseX, (x) => {
    if (!magnifyEnabled || isDisabled || !Number.isFinite(x)) return distance + 1;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return distance + 1;
    return x - (rect.left + rect.width / 2);
  });

  const targetScale = useTransform(deltaX, [-distance, 0, distance], [1, magnification, 1]);
  const targetLift = useTransform(deltaX, [-distance, 0, distance], [0, -7, 0]);

  const springScale = useSpring(targetScale, SPRING_MOUSE);
  const springLift = useSpring(targetLift, SPRING_MOUSE);

  return (
    <div
      ref={wrapperRef}
      data-slot="floating-dock-item"
      data-active={isActive ? "" : undefined}
      className="relative flex shrink-0 flex-col items-center"
    >
      <motion.div
        style={
          magnifyEnabled && !isDisabled
            ? { scale: springScale, y: springLift, transformOrigin: "50% 100%" }
            : undefined
        }
        className="flex items-center justify-center"
      >
        <Tooltip>
          <TooltipTrigger
            ref={buttonRef}
            type="button"
            disabled={isDisabled}
            tabIndex={tabIndex}
            data-dock-item={item.id}
            aria-label={item.label}
            aria-pressed={isActive}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            onClick={onActivate}
            className={cn(
              "inline-flex size-11 cursor-pointer items-center justify-center rounded-full border bg-none p-0 text-muted-foreground shadow-none",
              "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "active:scale-(--press-scale) motion-reduce:active:scale-100",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:cursor-not-allowed disabled:opacity-40",
              isActive
                ? "border-border-strong bg-surface-2 text-foreground"
                : "border-transparent bg-transparent hover:border-border hover:bg-surface-2/80 hover:text-foreground",
            )}
          >
            <span aria-hidden="true" className="inline-flex size-4.5 items-center justify-center">
              {item.icon}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={10} data-dock-tooltip="">
            <span>{item.label}</span>
            {item.shortcut ? <TooltipShortcut>{item.shortcut}</TooltipShortcut> : null}
          </TooltipContent>
        </Tooltip>
      </motion.div>

      <div className="mt-1 flex h-1.5 items-center justify-center" aria-hidden="true">
        {isActive ? (
          <motion.span
            layoutId={reduced ? undefined : indicatorGroupId}
            transition={layoutTransition}
            className="size-1 rounded-full bg-foreground"
          />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Spring-magnified floating action dock with `@ui-sdk/react/tooltip` labels,
 * roving horizontal keyboard focus (`ArrowLeft`, `ArrowRight`, `Home`, `End`),
 * automatic magnification suppression under reduced motion or touch-only devices,
 * opt-in sound, and UI SDK agent actions (`select`, `trigger`, `next`, `previous`).
 */
export function FloatingDock({
  items,
  activeId,
  defaultActiveId = null,
  onActiveChange,
  magnification = 1.28,
  distance = 120,
  tooltipDelay = 100,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: FloatingDockProps) {
  const t = useMessages("floating-dock", floatingDockMessages, labels);
  const { reduced: osReduced, layout } = useMotionPresets();
  const motionConfig = useContext(MotionConfigContext);
  const reduced = osReduced || motionConfig.reducedMotion === "always";
  const hoverCapable = useHoverCapable();
  const playClick = useSound(clickSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });
  const indicatorGroupId = useId();

  const [internalActiveId, setInternalActiveId] = useState<string | null>(defaultActiveId);
  const currentActiveId = activeId !== undefined ? activeId : internalActiveId;

  const firstEnabledIndex = useMemo(
    () => Math.max(0, items.findIndex((item) => !item.disabled)),
    [items],
  );
  const [focusedIndex, setFocusedIndex] = useState(firstEnabledIndex);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);

  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const disabledIds = useMemo(
    () => items.filter((item) => item.disabled).map((item) => item.id),
    [items],
  );

  const magnifyEnabled = hoverCapable && !reduced && !disabled;

  const activateItem = (id: string) => {
    const found = items.find((item) => item.id === id);
    if (!found || disabled || found.disabled) return;
    if (activeId === undefined) setInternalActiveId(id);
    onActiveChange?.(id);
    found.onSelect?.();
    if (sound) playClick({ pitch: 1.04 });
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled || items.length === 0) return;

    const findNextEnabled = (start: number, step: 1 | -1): number | null => {
      for (let offset = 1; offset <= items.length; offset++) {
        const candidate = (start + offset * step + items.length) % items.length;
        if (!items[candidate]?.disabled) return candidate;
      }
      return null;
    };

    let target: number | null = null;
    if (event.key === "ArrowRight") {
      target = findNextEnabled(index, 1);
    } else if (event.key === "ArrowLeft") {
      target = findNextEnabled(index, -1);
    } else if (event.key === "Home") {
      target = items.findIndex((item) => !item.disabled);
    } else if (event.key === "End") {
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i]?.disabled) {
          target = i;
          break;
        }
      }
    }

    if (target !== null && target >= 0 && target !== index) {
      event.preventDefault();
      setFocusedIndex(target);
      buttonRefs.current[target]?.focus();
      if (sound) playTick({ pitch: 1.0 });
    }
  };

  const resolvedLabel = ariaLabel ?? t("dockLabel");

  return (
    <FloatingDockRoot
      {...props}
      role="group"
      aria-label={resolvedLabel}
      activeId={currentActiveId ?? ""}
      itemIds={itemIds}
      disabledIds={disabledIds}
      disabled={disabled}
      onSelectItem={activateItem}
      data-magnify={magnifyEnabled ? "on" : "off"}
      className={cn("inline-flex max-w-full items-end justify-center data-[disabled]:opacity-55", className)}
    >
      <TooltipProvider delay={tooltipDelay} closeDelay={0}>
        <div
          role="toolbar"
          aria-label={resolvedLabel}
          onMouseMove={(event) => {
            if (magnifyEnabled) mouseX.set(event.clientX);
          }}
          onMouseLeave={() => {
            mouseX.set(Number.POSITIVE_INFINITY);
          }}
          className={cn(
            "inline-flex max-w-full items-end gap-1.5 rounded-full border border-border-strong/75 bg-card/95 px-3 pt-2 pb-1.5 backdrop-blur-md sm:gap-2.5 sm:px-3.5",
            "shadow-[0_1px_0_0_rgb(255_255_255/0.05)_inset,0_16px_36px_-18px_rgb(0_0_0/0.32)]",
            "dark:shadow-[0_1px_0_0_rgb(255_255_255/0.06)_inset,0_18px_40px_-16px_rgb(0_0_0/0.85)]",
          )}
        >
          {items.map((item, index) => {
            const isDisabled = disabled || Boolean(item.disabled);
            const isActive = currentActiveId === item.id;
            const effectiveFocus =
              focusedIndex >= 0 && focusedIndex < items.length && !items[focusedIndex]?.disabled
                ? focusedIndex
                : firstEnabledIndex;

            return (
              <DockItemSlot
                key={item.id}
                item={item}
                isActive={isActive}
                isDisabled={isDisabled}
                tabIndex={index === effectiveFocus && !isDisabled ? 0 : -1}
                mouseX={mouseX}
                magnifyEnabled={magnifyEnabled}
                magnification={magnification}
                distance={distance}
                reduced={reduced}
                layoutTransition={layout}
                indicatorGroupId={indicatorGroupId}
                buttonRef={(node) => {
                  buttonRefs.current[index] = node;
                }}
                onFocus={() => setFocusedIndex(index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onActivate={() => activateItem(item.id)}
              />
            );
          })}
        </div>
      </TooltipProvider>
    </FloatingDockRoot>
  );
}
