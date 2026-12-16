"use client";

import {
  createNavigationMenuController,
  type NavigationMenuController,
  type NavigationMenuMotion,
  type NavigationMenuOrientation,
  type NavigationMenuValueChangeReason,
  NavigationMenu as UiNavigationMenu,
  NavigationMenuContent as UiNavigationMenuContent,
  NavigationMenuIndicator as UiNavigationMenuIndicator,
  NavigationMenuItem as UiNavigationMenuItem,
  NavigationMenuLink as UiNavigationMenuLink,
  NavigationMenuLinkIcon as UiNavigationMenuLinkIcon,
  NavigationMenuList as UiNavigationMenuList,
  NavigationMenuTrigger as UiNavigationMenuTrigger,
  NavigationMenuViewport as UiNavigationMenuViewport,
} from "@ui-sdk/react/navigation-menu";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { mergeRefs } from "@/lib/merge-refs";
import {
  type OpenChange,
  POPUP_MOTION_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { withClasses } from "@/lib/with-classes";

export { createNavigationMenuController };
export type {
  NavigationMenuController,
  NavigationMenuMotion,
  NavigationMenuOrientation,
  NavigationMenuValueChangeReason,
};

const NAV_VIEWPORT = '[data-slot="navigation-menu-viewport"]';
const NAV_CONTENT = '[data-slot="navigation-menu-content"]';
const NAV_SURFACE = `${NAV_VIEWPORT}, ${NAV_CONTENT}`;

type NavigationMenuContextValue = {
  orientation: NavigationMenuOrientation;
  viewportRef: (node: HTMLElement | null) => void;
  contentRef: (node: HTMLElement | null) => void;
  hasViewport: boolean;
};

const NavigationMenuContext = createContext<NavigationMenuContextValue | null>(null);

export type NavigationMenuProps<T extends string = string> = ComponentProps<
  typeof UiNavigationMenu<T>
>;

/**
 * Animated site navigation landmark built on `@ui-sdk/react/navigation-menu`.
 * Supports horizontal and vertical layouts, gliding active indicator, directional panel transitions, and instant Escape.
 */
export function NavigationMenu<T extends string = string>({
  value: controlledValue,
  defaultValue,
  orientation = "horizontal",
  onValueChange,
  className,
  children,
  ...props
}: NavigationMenuProps<T>) {
  const [uncontrolledValue, setUncontrolledValue] = useState<T | null>(defaultValue ?? null);
  const resolvedValue = controlledValue !== undefined ? controlledValue : uncontrolledValue;
  const resolvedOpen = resolvedValue !== null;
  const openRef = useRef(resolvedOpen);
  openRef.current = resolvedOpen;

  const viewportMountedRef = useRef(false);
  const [hasViewport, setHasViewport] = useState(false);
  const viewportPanel = usePanelMotion(resolvedOpen, { panel: NAV_VIEWPORT });
  const contentPanel = usePanelMotion(resolvedOpen, { panel: NAV_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, NAV_SURFACE);

  const viewportRef = useCallback(
    (node: HTMLElement | null) => {
      const mounted = node !== null;
      if (viewportMountedRef.current !== mounted) {
        viewportMountedRef.current = mounted;
        setHasViewport(mounted);
      }
      viewportPanel.ref(node);
    },
    [viewportPanel],
  );

  const contentRef = useCallback(
    (node: HTMLElement | null) => {
      if (!viewportMountedRef.current) {
        contentPanel.ref(node);
      }
    },
    [contentPanel],
  );

  const handleValueChange = useCallback(
    (next: T | null, details: Parameters<NonNullable<NavigationMenuProps<T>["onValueChange"]>>[1]) => {
      const nextOpen = next !== null;
      if (refuseClose(nextOpen, details as unknown as OpenChange)) return;
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (openRef.current !== nextOpen) {
        if (viewportMountedRef.current) {
          viewportPanel.change(nextOpen, details as unknown as OpenChange);
        } else {
          contentPanel.change(nextOpen, details as unknown as OpenChange);
        }
      }
      if (controlledValue === undefined) setUncontrolledValue(next);
    },
    [contentPanel, controlledValue, onValueChange, refuseClose, viewportPanel],
  );

  return (
    <NavigationMenuContext.Provider
      value={{ orientation, viewportRef, contentRef, hasViewport }}
    >
      <UiNavigationMenu<T>
        {...(props as ComponentProps<typeof UiNavigationMenu<T>>)}
        orientation={orientation}
        value={controlledValue}
        defaultValue={controlledValue === undefined ? defaultValue : undefined}
        onValueChange={handleValueChange}
        className={withClasses(
          className,
          "relative inline-flex max-w-full items-center",
          "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        )}
      >
        {children}
      </UiNavigationMenu>
    </NavigationMenuContext.Provider>
  );
}

export type NavigationMenuListProps = ComponentProps<typeof UiNavigationMenuList>;

/** Top-level list holding `NavigationMenuItem` entries. */
export function NavigationMenuList({ className, ...props }: NavigationMenuListProps) {
  return (
    <UiNavigationMenuList
      {...props}
      className={withClasses(
        className,
        "relative m-0 flex list-none items-center gap-1 rounded-full border border-border bg-card p-1 text-card-foreground shadow-xs",
        // A tall pill would clip the first and last items, so a vertical list uses a 24 px curve.
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-3xl",
      )}
    />
  );
}

export type NavigationMenuItemProps = ComponentProps<typeof UiNavigationMenuItem>;

/** Individual item wrapping a top-level link or a `NavigationMenuTrigger` + `NavigationMenuContent` pair. */
export function NavigationMenuItem({ className, ...props }: NavigationMenuItemProps) {
  return (
    <UiNavigationMenuItem
      {...props}
      className={withClasses(className, "relative flex items-center")}
    />
  );
}

export type NavigationMenuTriggerProps = ComponentProps<typeof UiNavigationMenuTrigger> & {
  /** Automatically append a directional chevron indicator. Default: true */
  showChevron?: boolean;
};

/** Button trigger that opens its item's `NavigationMenuContent` on hover, click, or keyboard. */
export function NavigationMenuTrigger({
  showChevron = true,
  className,
  children,
  ...props
}: NavigationMenuTriggerProps) {
  const ctx = useContext(NavigationMenuContext);
  const vertical = ctx?.orientation === "vertical";

  return (
    <UiNavigationMenuTrigger
      {...props}
      className={withClasses(
        className,
        "group/trigger relative z-10 inline-flex h-8 cursor-pointer select-none items-center justify-between gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium text-foreground",
        "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:bg-surface-2 data-[open]:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
        vertical && "w-full",
      )}
    >
      {(state) => (
        <>
          <span>{typeof children === "function" ? children(state) : children}</span>
          {showChevron ? (
            vertical ? (
              <ChevronRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-fader-out)] group-data-[open]/trigger:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180"
              />
            ) : (
              <ChevronDown
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-fader-out)] group-data-[open]/trigger:rotate-180 motion-reduce:transition-none"
              />
            )
          ) : null}
        </>
      )}
    </UiNavigationMenuTrigger>
  );
}

export type NavigationMenuContentProps = Omit<
  ComponentProps<typeof UiNavigationMenuContent>,
  "arrowPadding" | "sideOffset"
> & {
  /**
   * Space to keep between the panel's corners and the `--arrow-offset` variable it sets, in pixels.
   * There is no arrow part, so it only matters for an arrow you draw at that variable yourself. Inside a
   * `NavigationMenuViewport`, set it on the viewport instead.
   * @defaultValue 6
   */
  arrowPadding?: number;
  /**
   * Gap between the trigger and the panel, in pixels.
   * @defaultValue 8
   */
  sideOffset?: number;
};

/**
 * Panel content rendered inside `NavigationMenuViewport` (with directional slide/crossfade)
 * or as its own positioned popup when no viewport is mounted.
 */
export function NavigationMenuContent({
  sideOffset = 8,
  className,
  ref,
  ...props
}: NavigationMenuContentProps) {
  const ctx = useContext(NavigationMenuContext);
  const standalone = !ctx?.hasViewport;

  return (
    <UiNavigationMenuContent
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, ctx?.contentRef)}
      className={withClasses(
        className,
        "p-3 text-popover-foreground outline-none",
        // Inside a NavigationMenuViewport: pinned to corner with directional crossfade/slide
        "in-data-[slot=navigation-menu-viewport]:absolute in-data-[slot=navigation-menu-viewport]:top-0 in-data-[slot=navigation-menu-viewport]:start-0 in-data-[slot=navigation-menu-viewport]:max-h-[var(--available-height,var(--panel-height))] in-data-[slot=navigation-menu-viewport]:overflow-y-auto",
        "in-data-[slot=navigation-menu-viewport]:[translate:0_0] in-data-[slot=navigation-menu-viewport]:opacity-100 in-data-[slot=navigation-menu-viewport]:transition-[opacity,translate] in-data-[slot=navigation-menu-viewport]:duration-200 in-data-[slot=navigation-menu-viewport]:ease-[var(--ease-fader-out)]",
        "data-[motion=from-end]:data-starting-style:opacity-0 data-[motion=from-end]:data-starting-style:[translate:28px_0] rtl:data-[motion=from-end]:data-starting-style:[translate:-28px_0]",
        "data-[motion=from-start]:data-starting-style:opacity-0 data-[motion=from-start]:data-starting-style:[translate:-28px_0] rtl:data-[motion=from-start]:data-starting-style:[translate:28px_0]",
        "data-[motion=to-end]:data-ending-style:opacity-0 data-[motion=to-end]:data-ending-style:[translate:28px_0] rtl:data-[motion=to-end]:data-ending-style:[translate:-28px_0]",
        "data-[motion=to-start]:data-ending-style:opacity-0 data-[motion=to-start]:data-ending-style:[translate:-28px_0] rtl:data-[motion=to-start]:data-ending-style:[translate:28px_0]",
        "motion-reduce:[translate:0_0]! motion-reduce:transition-none!",
        // Standalone popup when no viewport is rendered
        standalone && POPUP_MOTION_CLASS,
        standalone &&
          "z-50 max-h-(--available-height) overflow-y-auto rounded-2xl border border-border bg-popover shadow-[0_16px_40px_-14px_rgb(0_0_0/0.24)]",
      )}
    />
  );
}

export type NavigationMenuViewportProps = Omit<
  ComponentProps<typeof UiNavigationMenuViewport>,
  "arrowPadding" | "sideOffset"
> & {
  /**
   * Space to keep between the panel's corners and the `--arrow-offset` variable it sets, in pixels.
   * There is no arrow part, so it only matters for an arrow you draw at that variable yourself.
   * @defaultValue 6
   */
  arrowPadding?: number;
  /**
   * Gap between the trigger and the panel, in pixels.
   * @defaultValue 8
   */
  sideOffset?: number;
};

/** Shared animated popup viewport that smoothly resizes and glides between open `NavigationMenuContent` panels. */
export function NavigationMenuViewport({
  sideOffset = 8,
  className,
  ref,
  ...props
}: NavigationMenuViewportProps) {
  const ctx = useContext(NavigationMenuContext);

  return (
    <UiNavigationMenuViewport
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, ctx?.viewportRef)}
      className={withClasses(
        className,
        POPUP_MOTION_CLASS,
        "z-50 [--panel-height:var(--available-height)] w-(--viewport-width) h-(--viewport-height) max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-[0_16px_40px_-14px_rgb(0_0_0/0.24)] outline-none",
        "[transition-property:opacity,filter,translate,scale,width,height,left,top]",
        "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--popup-spring-duration),var(--popup-spring-duration),200ms,200ms,200ms,200ms]",
        "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--popup-spring),var(--popup-spring),var(--ease-fader-out),var(--ease-fader-out),var(--ease-fader-out),var(--ease-fader-out)]",
        "data-ending-style:[transition-duration:var(--popup-exit-ms)]",
        "data-instant:transition-none",
        "motion-reduce:[transition-property:opacity]! motion-reduce:[translate:0_0]! motion-reduce:[scale:1]! motion-reduce:[filter:none]!",
        "motion-reduce:[transition-duration:var(--popup-fade-ms)]! motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
      )}
    />
  );
}

export type NavigationMenuLinkProps = ComponentProps<typeof UiNavigationMenuLink>;

/** Accessible navigation link for both top-level bar items and panel link grids. */
export function NavigationMenuLink({ className, ...props }: NavigationMenuLinkProps) {
  return (
    <UiNavigationMenuLink
      {...props}
      className={withClasses(
        className,
        "relative z-10 flex cursor-pointer select-none items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground no-underline outline-none",
        "transition-colors duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "in-data-[slot=navigation-menu-list]:h-8 in-data-[slot=navigation-menu-list]:rounded-full in-data-[slot=navigation-menu-list]:px-3.5 in-data-[slot=navigation-menu-list]:py-0 in-data-[slot=navigation-menu-list]:font-medium",
        "in-data-[has-icons]:not-data-[has-icon]:ps-9",
        "data-[current]:bg-surface-2 data-[current]:font-medium data-[current]:text-foreground",
      )}
    />
  );
}

export type NavigationMenuLinkIconProps = ComponentProps<typeof UiNavigationMenuLinkIcon>;

/** Decorative icon slot inside `NavigationMenuLink`, skipped by screen readers and optionally mirrored in RTL. */
export function NavigationMenuLinkIcon({ className, ...props }: NavigationMenuLinkIconProps) {
  return (
    <UiNavigationMenuLinkIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4 data-[mirror]:rtl:-scale-x-100",
      )}
    />
  );
}

export type NavigationMenuIndicatorProps = ComponentProps<typeof UiNavigationMenuIndicator>;

/** Animated active indicator gliding beneath the open trigger or current top-level link. */
export function NavigationMenuIndicator({
  className,
  ...props
}: NavigationMenuIndicatorProps) {
  return (
    <UiNavigationMenuIndicator
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute z-20 left-0 bottom-0 h-0.5 rounded-full bg-fader-accent opacity-0 data-[visible]:opacity-100",
        // Inset from the item's ends so the line stays clear of the list's curved edge.
        "[translate:calc(var(--active-item-left,0px)+0.875rem)_0] [width:max(0px,calc(var(--active-item-width,0px)-1.75rem))]",
        "data-[orientation=vertical]:bottom-auto data-[orientation=vertical]:top-0 data-[orientation=vertical]:left-0 data-[orientation=vertical]:w-0.5 data-[orientation=vertical]:[translate:0_calc(var(--active-item-top,0px)+0.625rem)] data-[orientation=vertical]:[height:max(0px,calc(var(--active-item-height,0px)-1.25rem))]",
        "transition-[translate,width,height,opacity] duration-[var(--spring-layout-duration)] ease-[var(--spring-layout)]",
        "motion-reduce:transition-none",
      )}
    />
  );
}
