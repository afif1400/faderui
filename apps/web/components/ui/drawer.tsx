"use client";

import {
  createDrawerController,
  type SheetPhysics,
  sheetPhysics,
  Drawer as UiDrawer,
  DrawerBackdrop as UiDrawerBackdrop,
  DrawerClose as UiDrawerClose,
  DrawerContent as UiDrawerContent,
  DrawerDescription as UiDrawerDescription,
  DrawerHandle as UiDrawerHandle,
  DrawerOutlet as UiDrawerOutlet,
  DrawerShortcut as UiDrawerShortcut,
  DrawerTitle as UiDrawerTitle,
  DrawerTrigger as UiDrawerTrigger,
} from "@ui-sdk/react/drawer";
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
import { useBody, useKeepLayersAbove } from "@/lib/ui-sdk-dialog";
import { byKeyboard, type OpenChange, useLayerBridge } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createDrawerController, sheetPhysics };

const DRAWER_CONTENT = '[data-slot="drawer-content"]';

/** Snappy critically damped sheet spring tuned for Fader UI drawers (settles under ~300 ms). */
const DRAWER_PHYSICS: Partial<SheetPhysics> = {
  response: 0.2,
  dampingRatio: 0.98,
};

/** Default English labels for Drawer controls and resize handle. */
export const drawerMessages = {
  close: "Close drawer",
  resize: "Resize drawer",
};

type DrawerMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  backdropRef: (node: HTMLElement | null) => void;
};

const DrawerMotionContext = createContext<DrawerMotionContextValue | null>(null);

export type DrawerProps = Omit<ComponentProps<typeof UiDrawer>, "container" | "themeColor"> & {
  /**
   * Renders the popup into this element instead of `document.body`, like a container inside a shadow root
   * or an iframe. Nested popups render into it too, unless they set their own.
   */
  container?: ComponentProps<typeof UiDrawer>["container"];
  /**
   * Whether an existing `<meta name="theme-color">` darkens while the drawer is open, so Safari's
   * toolbars darken too. It goes 20% darker, less than the 45% black of `DrawerBackdrop`; pass
   * `physics={{ dim: 0.45 }}` to match the two. Written where motion starts and ends, never per frame.
   * @defaultValue false
   */
  themeColor?: boolean;
};

/**
 * Animated edge sheet built on `@ui-sdk/react/drawer`.
 * Slides smoothly from `bottom`, `right`, `left`, or `top`, supports drag-to-dismiss and snap points,
 * and closes instantaneously on keyboard Escape.
 */
export function Drawer({
  open: controlledOpen,
  defaultOpen,
  container,
  physics,
  onOpenChange,
  children,
  ...props
}: DrawerProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const body = useBody();
  const contentNodeRef = useRef<HTMLElement | null>(null);
  const backdropNodeRef = useRef<HTMLElement | null>(null);
  const contentInstantRef = useRef(false);
  const backdropInstantRef = useRef(false);

  const refuseClose = useLayerBridge(resolvedOpen, DRAWER_CONTENT, { pressAbove: true });
  useKeepLayersAbove(resolvedOpen);

  const resolvedPhysics = useMemo(
    () => (physics ? { ...DRAWER_PHYSICS, ...physics } : DRAWER_PHYSICS),
    [physics],
  );

  const attachInstant = useCallback(
    (ref: React.RefObject<HTMLElement | null>, flag: React.RefObject<boolean>) =>
      (node: HTMLElement | null) => {
        ref.current = node;
        if (!node) {
          flag.current = false;
          return;
        }
        node.toggleAttribute("data-instant", flag.current);
        if (flag.current) {
          flag.current = false;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => node.removeAttribute("data-instant")),
          );
        }
      },
    [],
  );

  const contentRef = useMemo(
    () => attachInstant(contentNodeRef, contentInstantRef),
    [attachInstant],
  );
  const backdropRef = useMemo(
    () => attachInstant(backdropNodeRef, backdropInstantRef),
    [attachInstant],
  );

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<DrawerProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;

      const instant = byKeyboard(details as unknown as OpenChange);
      contentInstantRef.current = instant;
      backdropInstantRef.current = instant;
      const content = contentNodeRef.current;
      const backdrop = backdropNodeRef.current;
      content?.toggleAttribute("data-instant", instant);
      backdrop?.toggleAttribute("data-instant", instant);

      // UI SDK drives drawer close via Web Animations API; finish those animations in the
      // next microtask when Escape dismisses so keyboard dismissal completes instantaneously.
      if (!next && instant) {
        queueMicrotask(() => {
          for (const node of [content, backdrop]) {
            for (const anim of node?.getAnimations?.() ?? []) anim.finish();
          }
        });
      }

      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, refuseClose],
  );

  return (
    <DrawerMotionContext.Provider value={{ contentRef, backdropRef }}>
      <UiDrawer
        {...props}
        container={container ?? body}
        physics={resolvedPhysics}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiDrawer>
    </DrawerMotionContext.Provider>
  );
}

export type DrawerTriggerProps = ComponentProps<typeof UiDrawerTrigger>;

/** Trigger button that opens its associated `Drawer`. */
export function DrawerTrigger({ className, ...props }: DrawerTriggerProps) {
  return (
    <UiDrawerTrigger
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

export type DrawerBackdropProps = ComponentProps<typeof UiDrawerBackdrop>;

/** Dimmed scrim rendered behind `DrawerContent`; opacity follows the sheet's drag progress. */
export function DrawerBackdrop({ className, ref, ...props }: DrawerBackdropProps) {
  const motion = useContext(DrawerMotionContext);

  return (
    <UiDrawerBackdrop
      {...props}
      ref={mergeRefs(ref, motion?.backdropRef)}
      className={withClasses(
        className,
        "fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]",
        "data-instant:transition-none data-interactive:pointer-events-none",
      )}
    />
  );
}

export type DrawerContentProps<Payload = unknown> = Omit<
  ComponentProps<typeof UiDrawerContent<Payload>>,
  "container"
> & {
  /**
   * Renders the popup into this element instead of the `container` of `Drawer`, or `document.body`
   * without one. Nested popups render into it too, unless they set their own.
   */
  container?: ComponentProps<typeof UiDrawerContent<Payload>>["container"];
  /** Show a top-right icon close button inside the sheet. Default: false */
  showCloseButton?: boolean;
  /** Show a subtle decorative drag bar on bottom and top sheets. Default: false */
  showGrip?: boolean;
  /** Localized accessible label overrides for the built-in close button. */
  labels?: Partial<typeof drawerMessages>;
};

/** Edge sheet surface supporting `bottom`, `top`, `left`, and `right` sides, drag-to-dismiss, and nested stacking. */
export function DrawerContent<Payload = unknown>({
  showCloseButton = false,
  showGrip = false,
  labels,
  className,
  children,
  ref,
  ...props
}: DrawerContentProps<Payload>) {
  const motion = useContext(DrawerMotionContext);
  const t = useMessages("drawer", drawerMessages, labels);

  const renderInner = (
    content: React.ReactNode,
    side: "top" | "right" | "bottom" | "left",
  ) => (
    <>
      {showGrip && (side === "bottom" || side === "top") ? (
        <div
          aria-hidden="true"
          className={cn(
            "mx-auto h-1.5 w-11 shrink-0 rounded-full bg-border-strong",
            side === "top" ? "order-last mt-2" : "-mt-1 mb-1",
          )}
        />
      ) : null}
      {content}
      {showCloseButton ? (
        <UiDrawerClose
          aria-label={t("close")}
          className={cn(
            "absolute top-3.5 right-3.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
            "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
            "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          <X className="size-4" aria-hidden="true" />
        </UiDrawerClose>
      ) : null}
    </>
  );

  return (
    <UiDrawerContent<Payload>
      {...props}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        "relative z-50 flex flex-col gap-4 border border-border bg-card p-6 text-card-foreground shadow-[0_20px_50px_-16px_rgb(0_0_0/0.28)] outline-none",
        "[scale:calc(1-var(--drawer-stack,0)*0.04)] transition-[scale] duration-250 ease-[var(--ease-drawer)]",
        "data-dragging:select-none data-dragging:transition-none data-swiping:transition-none data-instant:transition-none",
        "motion-reduce:transition-none",
        // Overscroll skirt hides any gap when dragged past the resting edge.
        "after:pointer-events-none after:absolute after:bg-card after:content-['']",
        "data-[side=bottom]:mx-auto data-[side=bottom]:h-fit data-[side=bottom]:max-h-[85dvh] data-[side=bottom]:w-full data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-2xl data-[side=bottom]:border-b-0 data-[side=bottom]:after:inset-x-[-1px] data-[side=bottom]:after:top-full data-[side=bottom]:after:h-24",
        "data-[side=top]:mx-auto data-[side=top]:h-fit data-[side=top]:max-h-[85dvh] data-[side=top]:w-full data-[side=top]:max-w-lg data-[side=top]:rounded-b-2xl data-[side=top]:border-t-0 data-[side=top]:after:inset-x-[-1px] data-[side=top]:after:bottom-full data-[side=top]:after:h-24",
        "data-[side=right]:ml-auto data-[side=right]:h-full data-[side=right]:w-[min(22rem,85vw)] data-[side=right]:rounded-l-2xl data-[side=right]:border-r-0 data-[side=right]:after:inset-y-0 data-[side=right]:after:left-full data-[side=right]:after:w-24",
        "data-[side=left]:mr-auto data-[side=left]:h-full data-[side=left]:w-[min(22rem,85vw)] data-[side=left]:rounded-r-2xl data-[side=left]:border-l-0 data-[side=left]:after:inset-y-0 data-[side=left]:after:right-full data-[side=left]:after:w-24",
      )}
    >
      {(state) =>
        renderInner(typeof children === "function" ? children(state) : children, state.side)
      }
    </UiDrawerContent>
  );
}

export type DrawerHandleProps = ComponentProps<typeof UiDrawerHandle> & {
  /** Localized accessible label overrides for the resize handle button. */
  labels?: Partial<typeof drawerMessages>;
};

/** Interactive drag-and-keyboard handle that steps a multi-snap `Drawer` between snap points. */
export function DrawerHandle({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: DrawerHandleProps) {
  const t = useMessages("drawer", drawerMessages, labels);

  return (
    <UiDrawerHandle
      {...props}
      aria-label={ariaLabel ?? t("resize")}
      className={withClasses(
        className,
        "group/handle mx-auto -mt-2 flex h-6 w-16 shrink-0 cursor-grab items-center justify-center rounded-full active:cursor-grabbing",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      {children ?? (
        <span
          aria-hidden="true"
          className="h-1.5 w-11 rounded-full bg-border-strong transition-colors duration-150 ease-[var(--ease-fader-out)] group-hover/handle:bg-muted-foreground"
        />
      )}
    </UiDrawerHandle>
  );
}

export interface DrawerHeaderProps extends ComponentProps<"div"> {}

/** Stack grouping `DrawerTitle` and `DrawerDescription` at the top of the sheet. */
export function DrawerHeader({ className, ...props }: DrawerHeaderProps) {
  return <div {...props} className={cn("flex flex-col gap-1.5", className)} />;
}

export interface DrawerFooterProps extends ComponentProps<"div"> {}

/** Action row aligned at the bottom of the sheet. */
export function DrawerFooter({ className, ...props }: DrawerFooterProps) {
  return (
    <div
      {...props}
      className={cn("mt-auto flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end", className)}
    />
  );
}

export type DrawerTitleProps = ComponentProps<typeof UiDrawerTitle>;

/** Accessible heading that names the drawer. */
export function DrawerTitle({ className, ...props }: DrawerTitleProps) {
  return (
    <UiDrawerTitle
      {...props}
      className={withClasses(className, "text-base font-semibold tracking-tight text-foreground")}
    />
  );
}

export type DrawerDescriptionProps = ComponentProps<typeof UiDrawerDescription>;

/** Supporting copy describing the drawer's purpose. */
export function DrawerDescription({ className, ...props }: DrawerDescriptionProps) {
  return (
    <UiDrawerDescription
      {...props}
      className={withClasses(className, "text-sm leading-relaxed text-muted-foreground")}
    />
  );
}

export type DrawerCloseProps = ComponentProps<typeof UiDrawerClose> & {
  /** Visual emphasis for the close button. Default: "outline" */
  variant?: "primary" | "outline";
};

/** Button that closes the drawer (or submits a drawer return value). */
export function DrawerClose({ variant = "outline", className, ...props }: DrawerCloseProps) {
  return (
    <UiDrawerClose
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

export type DrawerShortcutProps = ComponentProps<typeof UiDrawerShortcut>;

/** Keyboard shortcut hint displayed inside a drawer trigger. */
export function DrawerShortcut({ className, ...props }: DrawerShortcutProps) {
  return (
    <UiDrawerShortcut
      {...props}
      className={withClasses(
        className,
        "rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground",
      )}
    />
  );
}

export type DrawerOutletProps = Omit<ComponentProps<typeof UiDrawerOutlet>, "keyframes"> & {
  /**
   * Keyframes it plays as the drawer expands, like `{ scale: [1, 0.94] }`: the first while collapsed,
   * the last at the largest snap point. They run on the compositor when they're transforms or
   * opacity. An outlet outside the drawer skips them when the drawer starts out open (`open` or
   * `defaultOpen`) and plays them from the next open on. One inside `Drawer` always plays them.
   */
  keyframes?: ComponentProps<typeof UiDrawerOutlet>["keyframes"];
};

/** Background surface wrapper whose keyframes follow the drawer's expansion progress. */
export function DrawerOutlet({ className, ...props }: DrawerOutletProps) {
  return <UiDrawerOutlet {...props} className={withClasses(className, "origin-top will-change-transform")} />;
}
