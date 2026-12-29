"use client";

import {
  createPopoverController,
  Popover as UiPopover,
  PopoverArrow as UiPopoverArrow,
  PopoverClose as UiPopoverClose,
  PopoverContent as UiPopoverContent,
  PopoverDescription as UiPopoverDescription,
  type PopoverFinalFocus,
  type PopoverInitialFocus,
  PopoverShortcut as UiPopoverShortcut,
  PopoverTitle as UiPopoverTitle,
  PopoverTrigger as UiPopoverTrigger,
} from "@ui-sdk/react/popover";
import { X } from "lucide-react";
import { type ComponentProps, createContext, useCallback, useContext, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import {
  type OpenChange,
  POPUP_MOTION_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createPopoverController };

const POPOVER_CONTENT = '[data-slot="popover-content"]';

/** Default English labels for Popover controls. */
export const popoverMessages = {
  close: "Close popover",
};

type PopoverMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const PopoverMotionContext = createContext<PopoverMotionContextValue | null>(null);

export type PopoverProps = ComponentProps<typeof UiPopover>;

/**
 * Animated floating panel built on `@ui-sdk/react/popover`.
 * Pointer openings drop from the trigger on Fader UI's popup spring; keyboard Escape closes instantaneously.
 */
export function Popover({
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: PopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;

  const panel = usePanelMotion(resolvedOpen, { panel: POPOVER_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, POPOVER_CONTENT);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<PopoverProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  return (
    <PopoverMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiPopover
        {...props}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiPopover>
    </PopoverMotionContext.Provider>
  );
}

export type PopoverTriggerProps = ComponentProps<typeof UiPopoverTrigger>;

/** Trigger button that opens its associated `Popover`. */
export function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return (
    <UiPopoverTrigger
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
              "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
            )
      }
    />
  );
}

export type PopoverContentProps<Payload = unknown> = Omit<
  ComponentProps<typeof UiPopoverContent<Payload>>,
  "finalFocus" | "initialFocus" | "sideOffset"
> & {
  /**
   * Where focus goes when the popover opens. `"auto"` picks the first control inside, or the popover
   * itself when it has none or a touch opened it. `"content"` picks the popover itself and `"none"`
   * leaves focus where it is. A CSS selector, an element or a function picks a specific element.
   * Opening on hover never moves focus.
   * @defaultValue "auto"
   */
  initialFocus?: PopoverInitialFocus;
  /**
   * Where focus goes when the popover closes while focus is inside it. `"trigger"` returns it to the
   * trigger and `"none"` leaves it. A CSS selector, an element or a function picks a specific element.
   * @defaultValue "trigger"
   */
  finalFocus?: PopoverFinalFocus;
  /**
   * Gap between the trigger and the popover, in pixels.
   * @defaultValue 8
   */
  sideOffset?: number;
  /** Show a built-in top-right icon close button. Default: false */
  showCloseButton?: boolean;
  /** Localized accessible label overrides for the built-in close button. */
  labels?: Partial<typeof popoverMessages>;
};

/** Positioned floating surface with directional spring arrival, blur clear, and reduced-motion fade. */
export function PopoverContent<Payload = unknown>({
  sideOffset = 8,
  showCloseButton = false,
  labels,
  className,
  children,
  ref,
  ...props
}: PopoverContentProps<Payload>) {
  const motion = useContext(PopoverMotionContext);
  const t = useMessages("popover", popoverMessages, labels);

  const renderInner = (content: React.ReactNode) => (
    <>
      {content}
      {showCloseButton ? (
        <UiPopoverClose
          aria-label={t("close")}
          className={cn(
            "absolute top-3 right-3 inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
            "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
            "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          <X className="size-3.5" aria-hidden="true" />
        </UiPopoverClose>
      ) : null}
    </>
  );

  return (
    <UiPopoverContent<Payload>
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        POPUP_MOTION_CLASS,
        "z-50 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-[0_16px_40px_-14px_rgb(0_0_0/0.24)] outline-none",
        "data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-lg data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:border-b-0",
      )}
    >
      {typeof children === "function"
        ? (state) => renderInner(children(state))
        : renderInner(children)}
    </UiPopoverContent>
  );
}

export type PopoverArrowProps = ComponentProps<typeof UiPopoverArrow>;

/** Directional pointer arrow anchored to the active edge of `PopoverContent`. */
export function PopoverArrow({ className, ...props }: PopoverArrowProps) {
  return (
    <UiPopoverArrow
      {...props}
      className={withClasses(
        className,
        "pointer-events-none size-2.5 rotate-45 border border-border bg-popover",
        "data-[side=bottom]:-top-[5px] data-[side=bottom]:border-r-0 data-[side=bottom]:border-b-0",
        "data-[side=top]:-bottom-[5px] data-[side=top]:border-t-0 data-[side=top]:border-l-0",
        "data-[side=left]:-right-[5px] data-[side=left]:border-b-0 data-[side=left]:border-l-0",
        "data-[side=right]:-left-[5px] data-[side=right]:border-t-0 data-[side=right]:border-r-0",
      )}
    />
  );
}

export interface PopoverHeaderProps extends ComponentProps<"div"> {}

/** Stack grouping `PopoverTitle` and `PopoverDescription` at the top of the panel. */
export function PopoverHeader({ className, ...props }: PopoverHeaderProps) {
  return <div {...props} className={cn("flex flex-col gap-1", className)} />;
}

export interface PopoverFooterProps extends ComponentProps<"div"> {}

/** Action row aligned at the bottom of the popover panel. */
export function PopoverFooter({ className, ...props }: PopoverFooterProps) {
  return <div {...props} className={cn("flex items-center justify-end gap-2 pt-1", className)} />;
}

export type PopoverTitleProps = ComponentProps<typeof UiPopoverTitle>;

/** Accessible heading that names the popover panel. */
export function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return (
    <UiPopoverTitle
      {...props}
      className={withClasses(className, "text-sm font-semibold tracking-tight text-foreground")}
    />
  );
}

export type PopoverDescriptionProps = ComponentProps<typeof UiPopoverDescription>;

/** Supporting copy describing the popover's purpose. */
export function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
  return (
    <UiPopoverDescription
      {...props}
      className={withClasses(className, "text-xs leading-relaxed text-muted-foreground")}
    />
  );
}

export type PopoverCloseProps = Omit<ComponentProps<typeof UiPopoverClose>, "disabled"> & {
  /**
   * Stops the button from closing the popover. It can't be focused or pressed.
   * @defaultValue false
   */
  disabled?: boolean;
  /** Visual emphasis for the close button. Default: "outline" */
  variant?: "outline" | "primary";
};

/** Button that closes its parent `Popover`. */
export function PopoverClose({ variant = "outline", className, ...props }: PopoverCloseProps) {
  return (
    <UiPopoverClose
      {...props}
      className={withClasses(
        className,
        "inline-flex h-8 cursor-pointer select-none items-center justify-center rounded-full border px-3.5 text-xs font-medium",
        "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        variant === "primary"
          ? `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`
          : `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`,
      )}
    />
  );
}

export type PopoverShortcutProps = ComponentProps<typeof UiPopoverShortcut>;

/** Keyboard shortcut hint displayed inside a popover trigger. */
export function PopoverShortcut({ className, ...props }: PopoverShortcutProps) {
  return (
    <UiPopoverShortcut
      {...props}
      className={withClasses(
        className,
        "rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground",
      )}
    />
  );
}
