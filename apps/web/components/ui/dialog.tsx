"use client";

import {
  createDialogController,
  Dialog as UiDialog,
  DialogBackdrop as UiDialogBackdrop,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  DialogShortcut as UiDialogShortcut,
  DialogTitle as UiDialogTitle,
  DialogTrigger as UiDialogTrigger,
} from "@ui-sdk/react/dialog";
import { X } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { BACKDROP_CLASS, DIALOG_CONTENT, useBody, useKeepLayersAbove } from "@/lib/ui-sdk-dialog";
import { byKeyboard, type OpenChange, useLayerBridge, usePanelMotion } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createDialogController };

/** Default English labels for Dialog controls. */
export const dialogMessages = {
  close: "Close dialog",
};

type DialogMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  backdropRef: (node: HTMLElement | null) => void;
};

const DialogMotionContext = createContext<DialogMotionContextValue | null>(null);

export type DialogProps = Omit<ComponentProps<typeof UiDialog>, "container"> & {
  /**
   * Renders the popup into this element instead of `document.body`, like a container inside a shadow root
   * or an iframe. Nested popups render into it too, unless they set their own.
   */
  container?: ComponentProps<typeof UiDialog>["container"];
};

/**
 * Animated modal dialog built on `@ui-sdk/react/dialog`.
 * Pointer openings rise on Fader UI's popup spring; keyboard Escape closes instantaneously,
 * also when it shows as a sheet.
 */
export function Dialog({
  open: controlledOpen,
  defaultOpen,
  container,
  onOpenChange,
  children,
  ...props
}: DialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const body = useBody();
  const contentNodeRef = useRef<HTMLElement | null>(null);
  const backdropNodeRef = useRef<HTMLElement | null>(null);
  const backdropInstantRef = useRef(false);

  const panel = usePanelMotion(resolvedOpen, { panel: DIALOG_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, DIALOG_CONTENT, { pressAbove: true });
  useKeepLayersAbove(resolvedOpen);

  const contentRef = useMemo(() => mergeRefs(panel.ref, contentNodeRef), [panel.ref]);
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
    (next: boolean, details: Parameters<NonNullable<DialogProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      const instant = byKeyboard(details as unknown as OpenChange);
      backdropInstantRef.current = instant;
      backdropNodeRef.current?.toggleAttribute("data-instant", instant);
      panel.change(next, details as unknown as OpenChange);

      // UI SDK moves a sheet with the Web Animations API, which `data-instant` does not reach.
      // Finish that exit once it has started, as `Drawer` does, so Escape is instant here too.
      const content = contentNodeRef.current;
      const backdrop = backdropNodeRef.current;
      if (!next && instant && content?.dataset.presentation === "sheet") {
        queueMicrotask(() => {
          for (const node of [content, backdrop]) {
            for (const animation of node?.getAnimations?.() ?? []) animation.finish();
          }
        });
      }

      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  return (
    <DialogMotionContext.Provider value={{ contentRef, backdropRef }}>
      <UiDialog
        {...props}
        container={container ?? body}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiDialog>
    </DialogMotionContext.Provider>
  );
}

export type DialogTriggerProps = ComponentProps<typeof UiDialogTrigger>;

/** Trigger button that opens its associated `Dialog`. */
export function DialogTrigger({ className, ...props }: DialogTriggerProps) {
  return (
    <UiDialogTrigger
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

export type DialogBackdropProps = ComponentProps<typeof UiDialogBackdrop>;

/** Scrim layer rendered behind `DialogContent`. */
export function DialogBackdrop({ className, ref, ...props }: DialogBackdropProps) {
  const motion = useContext(DialogMotionContext);

  return (
    <UiDialogBackdrop
      {...props}
      ref={mergeRefs(ref, motion?.backdropRef)}
      className={withClasses(
        className,
        "fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] data-instant:transition-none",
        BACKDROP_CLASS,
      )}
    />
  );
}

export type DialogContentProps = Omit<
  ComponentProps<typeof UiDialogContent>,
  "container" | "inline"
> & {
  /**
   * Renders the popup into this element instead of the `container` of `Dialog`, or `document.body`
   * without one. Nested popups render into it too, unless they set their own.
   */
  container?: ComponentProps<typeof UiDialogContent>["container"];
  /**
   * Renders the dialog where it is in the page instead of above it, so it can stay inside a frame,
   * like an app preview. Pair it with `modal="trap-focus"` to keep the rest of the page usable. The
   * backdrop still renders in `document.body`: to keep it in the frame too, pass the frame as
   * `container` on `Dialog`.
   * @defaultValue false
   */
  inline?: ComponentProps<typeof UiDialogContent>["inline"];
  /** Show the built-in top-right icon close button. Default: true */
  showCloseButton?: boolean;
  /** Localized accessible label overrides for the built-in close button. */
  labels?: Partial<typeof dialogMessages>;
};

const CENTERED_CLASS = cn(
  "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(calc(100vw-2rem),28rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-[0_20px_50px_-16px_rgb(0_0_0/0.28)] outline-none",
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
);

// UI SDK lays a sheet out at the bottom of its own full-screen viewport and moves it with
// `translate`, so a sheet takes neither the centering nor the popup's own arrival and exit.
const SHEET_CLASS = cn(
  "relative z-50 mx-auto flex h-fit max-h-[85dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-2xl border border-b-0 border-border bg-card p-6 text-card-foreground outline-none",
  // UI SDK runs the motion itself. Any transition left on here, even the 0.01 ms one a page's
  // reduced-motion rule puts on every element, lands a frame late and leaves the sheet off screen.
  "transition-none",
  // The solid first shadow fills the gap under the sheet when it is dragged up past its rest.
  "shadow-[0_6rem_0_var(--card),0_20px_50px_-16px_rgb(0_0_0/0.28)]",
);

/** Dialog surface: centered with spring arrival, blur clear, and reduced-motion fade, or a sheet on the bottom edge. */
export function DialogContent({
  showCloseButton = true,
  labels,
  className,
  children,
  ref,
  ...props
}: DialogContentProps) {
  const motion = useContext(DialogMotionContext);
  const t = useMessages("dialog", dialogMessages, labels);

  const renderInner = (content: React.ReactNode) => (
    <>
      {content}
      {showCloseButton ? (
        <UiDialogClose
          aria-label={t("close")}
          className={cn(
            "absolute top-3.5 right-3.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
            "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
            "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          <X className="size-4" aria-hidden="true" />
        </UiDialogClose>
      ) : null}
    </>
  );

  return (
    <UiDialogContent
      {...props}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={(state) =>
        cn(
          state.presentation === "sheet" ? SHEET_CLASS : CENTERED_CLASS,
          typeof className === "function" ? className(state) : className,
        )
      }
    >
      {typeof children === "function"
        ? (state) => renderInner(children(state))
        : renderInner(children)}
    </UiDialogContent>
  );
}

export interface DialogHeaderProps extends ComponentProps<"div"> {}

/** Stack grouping `DialogTitle` and `DialogDescription` at the top of the dialog. */
export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <div {...props} className={cn("flex flex-col gap-1.5 pr-8", className)} />;
}

export interface DialogFooterProps extends ComponentProps<"div"> {}

/** Action row aligned at the bottom of the dialog. */
export function DialogFooter({ className, ...props }: DialogFooterProps) {
  return (
    <div
      {...props}
      className={cn("flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end", className)}
    />
  );
}

export type DialogTitleProps = ComponentProps<typeof UiDialogTitle>;

/** Accessible heading that names the dialog. */
export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return (
    <UiDialogTitle
      {...props}
      className={withClasses(className, "text-base font-semibold tracking-tight text-foreground")}
    />
  );
}

export type DialogDescriptionProps = ComponentProps<typeof UiDialogDescription>;

/** Supporting copy describing the dialog's purpose. */
export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <UiDialogDescription
      {...props}
      className={withClasses(className, "text-sm leading-relaxed text-muted-foreground")}
    />
  );
}

export type DialogCloseProps = ComponentProps<typeof UiDialogClose> & {
  /** Visual emphasis for the close button. Default: "outline" */
  variant?: "primary" | "outline";
};

/** Button that closes the dialog (or submits a dialog return value). */
export function DialogClose({
  variant = "outline",
  className,
  ...props
}: DialogCloseProps) {
  return (
    <UiDialogClose
      {...props}
      className={withClasses(
        className,
        "inline-flex h-9 cursor-pointer select-none items-center justify-center rounded-full border px-4 text-sm font-medium",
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

export type DialogShortcutProps = ComponentProps<typeof UiDialogShortcut>;

/** Keyboard shortcut hint displayed inside a dialog trigger. */
export function DialogShortcut({ className, ...props }: DialogShortcutProps) {
  return (
    <UiDialogShortcut
      {...props}
      className={withClasses(
        className,
        "rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground",
      )}
    />
  );
}
