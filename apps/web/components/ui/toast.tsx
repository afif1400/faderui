"use client";

import {
  createToaster,
  toast,
  Toast as UiToast,
  ToastAction as UiToastAction,
  ToastClose as UiToastClose,
  ToastDescription as UiToastDescription,
  ToastRegion as UiToastRegion,
  ToastTitle as UiToastTitle,
} from "@ui-sdk/react/toast";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { type ComponentProps, createContext, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { LIT } from "@/lib/material";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createToaster, toast };

/** Default English labels for Toast landmarks and dismiss buttons. */
export const toastMessages = {
  region: "Notifications",
  close: "Dismiss notification",
};

type ToastSide = NonNullable<ComponentProps<typeof UiToastRegion>["side"]>;
type ToastAlign = NonNullable<ComponentProps<typeof UiToastRegion>["align"]>;

// A toast moves in from the edge its region sits on. `--toast-away` points from that edge into
// the page, the way a collapsed stack grows.
const SIDE_CLASSES: Record<ToastSide, string> = {
  bottom: "bottom-4 [--toast-away:-1]",
  top: "top-4 [--toast-away:1] [--toast-from:calc(var(--popup-offset)*-1)]",
};

const ALIGN_CLASSES: Record<ToastAlign, string> = {
  start: "start-4",
  center: "left-1/2 -translate-x-1/2",
  end: "end-4",
};

const CANCEL_CLASS = cn(
  "inline-flex h-7 cursor-pointer items-center justify-center rounded-full px-3 text-xs font-medium text-muted-foreground",
  "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
  "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
);

// UI SDK draws the toasts inside its own list, so the gap goes on that list: one on the region never reaches them.
const REGION_OPEN_CLASS = "*:data-[slot=toast-list]:grid *:data-[slot=toast-list]:gap-2";

const REGION_STACK_CLASS =
  "h-(--toast-front-height) data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*0.5rem)]";

// The newest toast stays against the region's edge, so it never moves from under the pointer.
// Older toasts peek out behind it, cut to its height with their content hidden, and move clear of each other on expand.
// The fallbacks cover a toast's first frame, before UI SDK has placed it.
const TOAST_STACK_CLASSES = [
  "absolute inset-x-0 z-[calc(100-var(--toast-index,0))]",
  "[--toast-y:calc(var(--toast-index,0)*0.625rem*var(--toast-away))]",
  "data-expanded:[--toast-y:calc((var(--toast-offset,0px)+var(--toast-index,0)*0.5rem)*var(--toast-away))]",
  "[translate:0_var(--toast-y)] [scale:calc(1-var(--toast-index,0)*0.05)] data-expanded:[scale:1]",
  "not-data-front:not-data-expanded:h-(--toast-front-height) not-data-front:not-data-expanded:overflow-hidden",
  "not-data-front:not-data-expanded:*:opacity-0",
  "data-starting-style:[translate:0_calc(var(--toast-y)+var(--toast-from,var(--popup-offset)))]",
  "data-ending-style:[translate:0_calc(var(--toast-y)+0.01px)]",
  "data-swiping:[translate:var(--toast-swipe-x,0px)_calc(var(--toast-y)+var(--toast-swipe-y,0px))]",
  "motion-reduce:[translate:0_var(--toast-y)]! motion-reduce:[transition-property:opacity]!",
];

const ToastStackContext = createContext<ToastSide | null>(null);

export type ToastRegionProps = Omit<ComponentProps<typeof UiToastRegion>, "expanded"> & {
  /**
   * Whether every toast stays in full view. With `false`, older toasts collapse behind the newest one and the stack expands while the pointer or keyboard focus is in it.
   * @defaultValue true
   */
  expanded?: boolean;
  /** Localized accessible label overrides for the notifications landmark. */
  labels?: Partial<typeof toastMessages>;
};

/**
 * Viewport region rendering queued toasts with spring arrival, stacking, and swipe-to-dismiss.
 */
export function ToastRegion({
  side = "bottom",
  align = "end",
  expanded = true,
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ToastRegionProps) {
  const t = useMessages("toast", toastMessages, labels);

  return (
    <ToastStackContext.Provider value={expanded ? null : side}>
      <UiToastRegion
        {...props}
        side={side}
        align={align}
        expanded={expanded}
        aria-label={ariaLabel ?? t("region")}
        className={withClasses(
          className,
          "fixed z-50 flex w-[min(calc(100vw-2rem),23rem)] flex-col gap-2 outline-none",
          SIDE_CLASSES[side],
          ALIGN_CLASSES[align],
          expanded ? REGION_OPEN_CLASS : REGION_STACK_CLASS,
        )}
      >
        {children ??
          (({ cancel }) => (
            <Toast>
              <div className="min-w-0 flex-1">
                <ToastTitle />
                <ToastDescription />
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {cancel ? (
                  <UiToastClose action={cancel.onCancel} className={CANCEL_CLASS}>
                    {cancel.label}
                  </UiToastClose>
                ) : null}
                <ToastAction />
                <ToastClose labels={labels} />
              </div>
            </Toast>
          ))}
      </UiToastRegion>
    </ToastStackContext.Provider>
  );
}

export type ToastProps = ComponentProps<typeof UiToast> & {
  /** Show a matching semantic status icon based on the toast's `data-type`. Default: true */
  showIcon?: boolean;
};

/** Individual notification card animated on Fader UI's popup spring. */
export function Toast({
  showIcon = true,
  className,
  children,
  ...props
}: ToastProps) {
  const stackSide = useContext(ToastStackContext);

  return (
    <UiToast
      {...props}
      className={withClasses(
        className,
        "group/toast relative flex w-full items-start gap-3 rounded-2xl border border-border bg-card p-3.5 text-card-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.24)] outline-none",
        "[translate:0_0] [scale:1] [filter:blur(0)]",
        "[transition-property:opacity,translate,scale,filter]",
        "[transition-duration:var(--popup-fade-ms),var(--popup-spring-duration),var(--popup-spring-duration),var(--popup-fade-ms)]",
        "[transition-timing-function:var(--ease-fader-out),var(--popup-spring),var(--popup-spring),var(--ease-fader-out)]",
        "data-starting-style:opacity-0 data-starting-style:[translate:0_var(--toast-from,var(--popup-offset))] data-starting-style:[filter:blur(var(--popup-blur))]",
        "data-ending-style:opacity-0 data-ending-style:[translate:0_0.01px] data-ending-style:[filter:blur(calc(var(--popup-blur)/2))]",
        "data-ending-style:[transition-duration:var(--popup-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
        "data-swiping:select-none data-swiping:transition-none data-swiping:[translate:var(--toast-swipe-x,0px)_var(--toast-swipe-y,0px)]",
        "motion-reduce:[translate:0_0]! motion-reduce:[filter:none]!",
        "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
        "motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        stackSide && [
          TOAST_STACK_CLASSES,
          stackSide === "top" ? "top-0 origin-bottom" : "bottom-0 origin-top",
        ],
      )}
    >
      {(state) => (
        <>
          {showIcon && state.type !== "default" ? (
            <span className="mt-0.5 shrink-0" aria-hidden="true">
              {state.type === "success" ? <CheckCircle2 className="size-4 text-success" /> : null}
              {state.type === "info" ? <Info className="size-4 text-sky" /> : null}
              {state.type === "warning" ? <AlertTriangle className="size-4 text-warning" /> : null}
              {state.type === "error" ? <XCircle className="size-4 text-destructive" /> : null}
              {state.type === "loading" ? (
                <Loader2 className="size-4 animate-spin text-fader-accent motion-reduce:animate-none" />
              ) : null}
            </span>
          ) : null}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </UiToast>
  );
}

export type ToastTitleProps = ComponentProps<typeof UiToastTitle>;

/** Concise primary heading inside a `Toast`. */
export function ToastTitle({ className, ...props }: ToastTitleProps) {
  return (
    <UiToastTitle
      {...props}
      className={withClasses(className, "text-sm font-medium leading-snug text-foreground")}
    />
  );
}

export type ToastDescriptionProps = ComponentProps<typeof UiToastDescription>;

/** Optional secondary detail inside a `Toast`. */
export function ToastDescription({ className, ...props }: ToastDescriptionProps) {
  return (
    <UiToastDescription
      {...props}
      className={withClasses(className, "mt-0.5 text-xs leading-relaxed text-muted-foreground")}
    />
  );
}

export type ToastActionProps = ComponentProps<typeof UiToastAction>;

/** Action button (such as Undo) rendered inside a `Toast`. */
export function ToastAction({ className, ...props }: ToastActionProps) {
  return (
    <UiToastAction
      {...props}
      className={withClasses(
        className,
        "inline-flex h-7 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-2 px-3 text-xs font-medium text-foreground",
        LIT,
        "transition-[background-color,border-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong hover:bg-surface-3 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    />
  );
}

export type ToastCloseProps = ComponentProps<typeof UiToastClose> & {
  /** Localized accessible label overrides for the dismiss button. */
  labels?: Partial<typeof toastMessages>;
};

/** Dismiss trigger rendered inside a `Toast`. */
export function ToastClose({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ToastCloseProps) {
  const t = useMessages("toast", toastMessages, labels);

  return (
    <UiToastClose
      {...props}
      aria-label={ariaLabel ?? t("close")}
      className={withClasses(
        className,
        "inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
        "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      {children ?? <X className="size-3.5" aria-hidden="true" />}
    </UiToastClose>
  );
}
