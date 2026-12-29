"use client";

import {
  createTooltipController,
  Tooltip as UiTooltip,
  TooltipArrow as UiTooltipArrow,
  TooltipContent as UiTooltipContent,
  TooltipShortcut as UiTooltipShortcut,
  TooltipTrigger as UiTooltipTrigger,
} from "@ui-sdk/react/tooltip";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { CHIP } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { type OpenChange, useLayerBridge, usePanelMotion } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createTooltipController };

const TOOLTIP_CONTENT = '[data-slot="tooltip-content"]';

const TOOLTIP_MOTION_CLASS = cn(
  "origin-(--transform-origin) [translate:0_0] [scale:1] [filter:blur(0)]",
  "[transition-property:opacity,filter,translate,scale]",
  "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--tooltip-spring-duration),var(--tooltip-spring-duration)]",
  "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--tooltip-spring),var(--tooltip-spring)]",
  "[--tooltip-from:0_calc(var(--tooltip-offset)*-1)] data-[side=top]:[--tooltip-from:0_var(--tooltip-offset)]",
  "data-[side=right]:[--tooltip-from:calc(var(--tooltip-offset)*-1)_0] data-[side=left]:[--tooltip-from:var(--tooltip-offset)_0]",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:opacity-0",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:[translate:var(--tooltip-from)]",
  "[&[data-starting-style]:not([data-instant],[data-reopen])]:[filter:blur(var(--tooltip-blur))]",
  "data-ending-style:opacity-0 data-ending-style:[translate:0_0.01px]",
  "data-ending-style:[filter:blur(calc(var(--tooltip-blur)/2))]",
  "data-ending-style:[transition-duration:var(--tooltip-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
  "[&[data-instant]:not([data-reopen])]:transition-none",
  "motion-reduce:[translate:0_0]! motion-reduce:[scale:1]! motion-reduce:[filter:none]!",
  "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
  "motion-reduce:data-ending-style:[transition-duration:var(--tooltip-exit-ms)]!",
);

type TooltipProviderContextValue = {
  delay?: number;
  closeDelay?: number;
};

const TooltipProviderContext = createContext<TooltipProviderContextValue | null>(null);

export type TooltipProviderProps = {
  /** Shared open delay in milliseconds for nested `Tooltip` instances. */
  delay?: number;
  /** Shared close delay in milliseconds for nested `Tooltip` instances. */
  closeDelay?: number;
  /** Tooltips that inherit these timing defaults. */
  children: ReactNode;
};

/**
 * Optional configuration wrapper providing shared `delay` and `closeDelay` defaults to nested tooltips.
 * `@ui-sdk/react/tooltip` coordinates group handoff automatically even without a provider.
 */
export function TooltipProvider({ delay, closeDelay, children }: TooltipProviderProps) {
  const value = useMemo(() => ({ delay, closeDelay }), [delay, closeDelay]);
  return (
    <TooltipProviderContext.Provider value={value}>{children}</TooltipProviderContext.Provider>
  );
}

type TooltipMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const TooltipMotionContext = createContext<TooltipMotionContextValue | null>(null);

export type TooltipProps = ComponentProps<typeof UiTooltip>;

/**
 * Animated hint tooltip built on `@ui-sdk/react/tooltip`.
 * Uses Fader UI's tooltip spring, supports shared handoff gliding across neighbouring triggers,
 * and closes instantaneously on keyboard Escape.
 */
export function Tooltip({
  open: controlledOpen,
  defaultOpen,
  delay,
  closeDelay,
  onOpenChange,
  children,
  ...props
}: TooltipProps) {
  const provider = useContext(TooltipProviderContext);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;

  const panel = usePanelMotion(resolvedOpen, { panel: TOOLTIP_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, TOOLTIP_CONTENT);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<TooltipProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  return (
    <TooltipMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiTooltip
        {...props}
        delay={delay ?? provider?.delay}
        closeDelay={closeDelay ?? provider?.closeDelay}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiTooltip>
    </TooltipMotionContext.Provider>
  );
}

export type TooltipTriggerProps = ComponentProps<typeof UiTooltipTrigger>;

/** Interactive trigger button named or described by `TooltipContent`. */
export function TooltipTrigger({ className, ...props }: TooltipTriggerProps) {
  return (
    <UiTooltipTrigger
      {...props}
      className={
        props.render
          ? className
          : withClasses(
              className,
              "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-foreground",
              CHIP,
              "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            )
      }
    />
  );
}

export type TooltipContentProps<Payload = unknown> = Omit<
  ComponentProps<typeof UiTooltipContent<Payload>>,
  "sideOffset"
> & {
  /**
   * Gap between the trigger and the tooltip, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
};

/** Compact floating hint animated on Fader UI's tooltip tokens with shared-trigger glide support. */
export function TooltipContent<Payload = unknown>({
  sideOffset = 6,
  className,
  ref,
  ...props
}: TooltipContentProps<Payload>) {
  const motion = useContext(TooltipMotionContext);

  return (
    <UiTooltipContent<Payload>
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        TOOLTIP_MOTION_CLASS,
        "z-50 inline-flex max-w-xs items-center gap-2 rounded-lg border border-border/15 bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-[0_10px_24px_-10px_rgb(0_0_0/0.32)]",
      )}
    />
  );
}

export type TooltipArrowProps = ComponentProps<typeof UiTooltipArrow>;

/** Directional pointer arrow anchored to the active edge of `TooltipContent`. */
export function TooltipArrow({ className, ...props }: TooltipArrowProps) {
  return (
    <UiTooltipArrow
      {...props}
      className={withClasses(
        className,
        "pointer-events-none size-2 rotate-45 bg-primary",
        "data-[side=bottom]:-top-1",
        "data-[side=top]:-bottom-1",
        "data-[side=left]:-right-1",
        "data-[side=right]:-left-1",
      )}
    />
  );
}

export type TooltipShortcutProps = ComponentProps<typeof UiTooltipShortcut>;

/** Platform-formatted keyboard shortcut badge displayed inside `TooltipContent`. */
export function TooltipShortcut({ className, ...props }: TooltipShortcutProps) {
  return (
    <UiTooltipShortcut
      {...props}
      className={withClasses(
        className,
        "rounded bg-primary-foreground/15 px-1 py-0.5 font-mono text-[10px] leading-none text-primary-foreground/85",
      )}
    />
  );
}
