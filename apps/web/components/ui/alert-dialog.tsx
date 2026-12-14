"use client";

import {
  AlertDialog as UiAlertDialog,
  AlertDialogBackdrop as UiAlertDialogBackdrop,
  AlertDialogClose as UiAlertDialogClose,
  AlertDialogContent as UiAlertDialogContent,
  AlertDialogDescription as UiAlertDialogDescription,
  AlertDialogShortcut as UiAlertDialogShortcut,
  AlertDialogTitle as UiAlertDialogTitle,
  AlertDialogTrigger as UiAlertDialogTrigger,
  confirm,
  createAlertDialogController,
  createConfirm,
} from "@ui-sdk/react/alert-dialog";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { BACKDROP_CLASS, useBody, useKeepLayersAbove } from "@/lib/ui-sdk-dialog";
import { byKeyboard, type OpenChange, useLayerBridge, usePanelMotion } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";

export { confirm, createAlertDialogController, createConfirm };

const ALERT_DIALOG_CONTENT = '[data-slot="alert-dialog-content"]';

/** Default English assistive messages for AlertDialog announcements. */
export const alertDialogMessages = {
  pending: "Working on your request",
};

type AlertDialogMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  backdropRef: (node: HTMLElement | null) => void;
};

const AlertDialogMotionContext = createContext<AlertDialogMotionContextValue | null>(null);

export type AlertDialogProps = ComponentProps<typeof UiAlertDialog> & {
  /** Localized assistive announcement overrides for pending async actions. */
  labels?: Partial<typeof alertDialogMessages>;
};

/**
 * Animated confirmation dialog built on `@ui-sdk/react/alert-dialog`.
 * Stays modal, ignores outside presses, and requires an explicit answer or Escape.
 */
export function AlertDialog({
  open: controlledOpen,
  defaultOpen,
  container,
  pendingAnnouncement,
  labels,
  onOpenChange,
  children,
  ...props
}: AlertDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const body = useBody();
  const t = useMessages("alert-dialog", alertDialogMessages, labels);
  const backdropNodeRef = useRef<HTMLElement | null>(null);
  const backdropInstantRef = useRef(false);

  const panel = usePanelMotion(resolvedOpen, { panel: ALERT_DIALOG_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, ALERT_DIALOG_CONTENT, { pressAbove: true });
  useKeepLayersAbove(resolvedOpen);

  const backdropRef = useCallback((node: HTMLElement | null) => {
    backdropNodeRef.current = node;
    if (!node) {
      backdropInstantRef.current = false;
      return;
    }
    node.toggleAttribute("data-instant", backdropInstantRef.current);
    if (backdropInstantRef.current) {
      backdropInstantRef.current = false;
      requestAnimationFrame(() => requestAnimationFrame(() => node.removeAttribute("data-instant")));
    }
  }, []);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<AlertDialogProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      const instant = byKeyboard(details as unknown as OpenChange);
      backdropInstantRef.current = instant;
      backdropNodeRef.current?.toggleAttribute("data-instant", instant);
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  return (
    <AlertDialogMotionContext.Provider value={{ contentRef: panel.ref, backdropRef }}>
      <UiAlertDialog
        {...props}
        container={container ?? body}
        pendingAnnouncement={pendingAnnouncement ?? t("pending")}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiAlertDialog>
    </AlertDialogMotionContext.Provider>
  );
}

export type AlertDialogTriggerProps = ComponentProps<typeof UiAlertDialogTrigger> & {
  /** Visual emphasis for the trigger button. Default: "outline" */
  variant?: "outline" | "destructive";
};

/** Trigger button that opens its associated `AlertDialog`. */
export function AlertDialogTrigger({
  variant = "outline",
  className,
  ...props
}: AlertDialogTriggerProps) {
  return (
    <UiAlertDialogTrigger
      {...props}
      className={
        props.render
          ? className
          : cn(
              "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium shadow-xs",
              "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "active:scale-(--press-scale) motion-reduce:active:scale-100",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
              variant === "destructive"
                ? "border-destructive/30 bg-destructive/10 text-destructive hover:border-destructive/50 hover:bg-destructive/15"
                : "border-border bg-card text-foreground hover:border-border-strong hover:bg-surface-2",
              className,
            )
      }
    />
  );
}

export type AlertDialogBackdropProps = ComponentProps<typeof UiAlertDialogBackdrop>;

/** Scrim layer rendered behind `AlertDialogContent`. */
export function AlertDialogBackdrop({ className, ref, ...props }: AlertDialogBackdropProps) {
  const motion = useContext(AlertDialogMotionContext);

  return (
    <UiAlertDialogBackdrop
      {...props}
      ref={mergeRefs(ref, motion?.backdropRef)}
      className={cn(
        "fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] data-instant:transition-none",
        BACKDROP_CLASS,
        className,
      )}
    />
  );
}

export type AlertDialogContentProps<Payload = unknown> = ComponentProps<
  typeof UiAlertDialogContent<Payload>
>;

/** Centered alert dialog surface with spring rise, blur clear, and reduced-motion fade. */
export function AlertDialogContent<Payload = unknown>({
  className,
  ref,
  ...props
}: AlertDialogContentProps<Payload>) {
  const motion = useContext(AlertDialogMotionContext);

  return (
    <UiAlertDialogContent<Payload>
      {...props}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={cn(
        "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(calc(100vw-2rem),26rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-[0_20px_50px_-16px_rgb(0_0_0/0.28)] outline-none",
        "[translate:0_0] [filter:blur(0)]",
        "[transition-property:opacity,filter,translate]",
        "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--popup-spring-duration)]",
        "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--popup-spring)]",
        "[&[data-starting-style]:not([data-instant],[data-reopen])]:opacity-0",
        "[&[data-starting-style]:not([data-instant],[data-reopen])]:[translate:0_var(--dialog-offset)]",
        "[&[data-starting-style]:not([data-instant],[data-reopen])]:[filter:blur(var(--popup-blur))]",
        "data-ending-style:opacity-0 data-ending-style:[translate:0_0.01px]",
        "data-ending-style:[filter:blur(calc(var(--popup-blur)/2))]",
        "data-ending-style:[transition-duration:var(--popup-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
        "data-instant:transition-none",
        "motion-reduce:[translate:0_0]! motion-reduce:[filter:none]!",
        "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
        "motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
        className,
      )}
    />
  );
}

export interface AlertDialogHeaderProps extends ComponentProps<"div"> {}

/** Stack grouping `AlertDialogTitle` and `AlertDialogDescription` at the top of the alert dialog. */
export function AlertDialogHeader({ className, ...props }: AlertDialogHeaderProps) {
  return <div {...props} className={cn("flex flex-col gap-1.5", className)} />;
}

export interface AlertDialogFooterProps extends ComponentProps<"div"> {}

/** Action row aligned at the bottom of the alert dialog. */
export function AlertDialogFooter({ className, ...props }: AlertDialogFooterProps) {
  return (
    <div
      {...props}
      className={cn("flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end", className)}
    />
  );
}

export type AlertDialogTitleProps = ComponentProps<typeof UiAlertDialogTitle>;

/** Accessible heading that names the alert dialog question. */
export function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return (
    <UiAlertDialogTitle
      {...props}
      className={cn("text-base font-semibold tracking-tight text-foreground", className)}
    />
  );
}

export type AlertDialogDescriptionProps = ComponentProps<typeof UiAlertDialogDescription>;

/** Supporting copy explaining the consequence of confirming the alert dialog. */
export function AlertDialogDescription({ className, ...props }: AlertDialogDescriptionProps) {
  return (
    <UiAlertDialogDescription
      {...props}
      className={cn("text-sm leading-relaxed text-muted-foreground", className)}
    />
  );
}

export type AlertDialogCloseProps = ComponentProps<typeof UiAlertDialogClose> & {
  /** Visual emphasis for the answer button. Default: "outline" */
  variant?: "outline" | "primary" | "destructive";
};

/** Button that answers and closes the alert dialog, optionally running an async `action`. */
export function AlertDialogClose({
  variant = "outline",
  className,
  ...props
}: AlertDialogCloseProps) {
  return (
    <UiAlertDialogClose
      {...props}
      className={cn(
        "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[pending]:cursor-wait data-[pending]:opacity-80",
        variant === "destructive"
          ? "border-transparent bg-destructive text-white shadow-xs hover:bg-destructive/90"
          : variant === "primary"
            ? "border-transparent bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
            : "border-border bg-card text-foreground hover:border-border-strong hover:bg-surface-2",
        className,
      )}
    />
  );
}

export type AlertDialogShortcutProps = ComponentProps<typeof UiAlertDialogShortcut>;

/** Keyboard shortcut hint displayed inside an alert dialog trigger. */
export function AlertDialogShortcut({ className, ...props }: AlertDialogShortcutProps) {
  return (
    <UiAlertDialogShortcut
      {...props}
      className={cn(
        "rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground",
        className,
      )}
    />
  );
}
