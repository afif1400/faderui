"use client";

import {
  createScrollAreaController,
  ScrollArea as UiScrollArea,
  ScrollAreaContent as UiScrollAreaContent,
  ScrollAreaCorner as UiScrollAreaCorner,
  ScrollAreaScrollbar as UiScrollAreaScrollbar,
  ScrollAreaScrollToEnd as UiScrollAreaScrollToEnd,
  ScrollAreaThumb as UiScrollAreaThumb,
  ScrollAreaViewport as UiScrollAreaViewport,
  type ScrollAreaType,
} from "@ui-sdk/react/scroll-area";
import { ArrowDown } from "lucide-react";
import type { ComponentProps, CSSProperties } from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { withClasses } from "@/lib/with-classes";

export { createScrollAreaController };
export type { ScrollAreaType };

/** Default English labels for `ScrollArea` helper controls. */
export const scrollAreaMessages = {
  scrollToEnd: "Jump to latest",
};

export type ScrollAreaFade = boolean | "vertical" | "horizontal" | "both";

export type ScrollAreaProps = ComponentProps<typeof UiScrollArea> & {
  /**
   * Show soft edge fade masks scaled from UI SDK's overflow variables. `true` and `"vertical"` fade the top and
   * bottom edges, `"horizontal"` the left and right edges, and `"both"` all four. Default: false
   */
  fade?: ScrollAreaFade;
};

const TOP_FADE_STYLE = {
  "--scroll-area-overflow-y-start": "inherit",
  height: "min(2rem, var(--scroll-area-overflow-y-start, 0px))",
} as CSSProperties;

const BOTTOM_FADE_STYLE = {
  "--scroll-area-overflow-y-end": "inherit",
  height: "min(2rem, var(--scroll-area-overflow-y-end, 0px))",
} as CSSProperties;

const LEFT_FADE_STYLE = {
  "--scroll-area-overflow-x-start": "inherit",
  width: "min(2rem, var(--scroll-area-overflow-x-start, 0px))",
} as CSSProperties;

const RIGHT_FADE_STYLE = {
  "--scroll-area-overflow-x-end": "inherit",
  width: "min(2rem, var(--scroll-area-overflow-x-end, 0px))",
} as CSSProperties;

/**
 * Custom scrollable viewport built on `@ui-sdk/react/scroll-area`.
 * Keeps native wheel, touch, keyboard, and find-in-page scrolling while layering
 * auto-hiding styled scrollbars, a corner fill, and optional edge fade masks.
 */
export function ScrollArea({
  fade = false,
  className,
  children,
  ...props
}: ScrollAreaProps) {
  const showVerticalFade = fade === true || fade === "vertical" || fade === "both";
  const showHorizontalFade = fade === "horizontal" || fade === "both";

  return (
    <UiScrollArea
      {...props}
      className={withClasses(className, "relative overflow-hidden")}
    >
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {showVerticalFade ? (
            <>
              <div
                aria-hidden="true"
                data-slot="scroll-area-fade-top"
                style={TOP_FADE_STYLE}
                className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-linear-to-b from-card to-transparent"
              />
              <div
                aria-hidden="true"
                data-slot="scroll-area-fade-bottom"
                style={BOTTOM_FADE_STYLE}
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-card to-transparent"
              />
            </>
          ) : null}
          {showHorizontalFade ? (
            <>
              <div
                aria-hidden="true"
                data-slot="scroll-area-fade-start"
                style={LEFT_FADE_STYLE}
                className="pointer-events-none absolute inset-y-0 start-0 z-10 bg-linear-to-r from-card to-transparent"
              />
              <div
                aria-hidden="true"
                data-slot="scroll-area-fade-end"
                style={RIGHT_FADE_STYLE}
                className="pointer-events-none absolute inset-y-0 end-0 z-10 bg-linear-to-l from-card to-transparent"
              />
            </>
          ) : null}
        </>
      )}
    </UiScrollArea>
  );
}

export type ScrollAreaViewportProps = ComponentProps<typeof UiScrollAreaViewport>;

/** Native scrollable container filling its parent `ScrollArea`. */
export function ScrollAreaViewport({ className, ...props }: ScrollAreaViewportProps) {
  return (
    <UiScrollAreaViewport
      {...props}
      className={withClasses(
        className,
        "size-full rounded-[inherit] outline-none",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      )}
    />
  );
}

export type ScrollAreaContentProps = ComponentProps<typeof UiScrollAreaContent>;

/** Inner content wrapper measured by `ScrollArea` to track overflow along both axes. */
export function ScrollAreaContent({ className, ...props }: ScrollAreaContentProps) {
  return <UiScrollAreaContent {...props} className={withClasses(className, "min-w-full")} />;
}

export type ScrollAreaScrollbarProps = ComponentProps<typeof UiScrollAreaScrollbar>;

/** Auto-hiding vertical or horizontal scrollbar track overlaid on `ScrollArea`. */
export function ScrollAreaScrollbar({ className, ...props }: ScrollAreaScrollbarProps) {
  return (
    <UiScrollAreaScrollbar
      {...props}
      className={withClasses(
        className,
        "z-20 flex touch-none select-none opacity-0 pointer-events-none",
        "transition-opacity duration-200 ease-[var(--ease-fader-out)] motion-reduce:transition-none",
        "data-[visible]:opacity-100 data-[visible]:pointer-events-auto",
        "data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:p-0.5",
        "data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:p-0.5",
      )}
    />
  );
}

export type ScrollAreaThumbProps = ComponentProps<typeof UiScrollAreaThumb>;

/** Draggable thumb sized and positioned by UI SDK's scrollbar variables. */
export function ScrollAreaThumb({ className, ...props }: ScrollAreaThumbProps) {
  return (
    <UiScrollAreaThumb
      {...props}
      className={withClasses(
        className,
        "relative cursor-pointer rounded-full bg-border-strong/75",
        "transition-colors duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-muted-foreground/60 data-[dragging]:bg-fader-accent",
        "data-[orientation=vertical]:w-full",
        "data-[orientation=horizontal]:h-full",
      )}
    />
  );
}

export type ScrollAreaCornerProps = ComponentProps<typeof UiScrollAreaCorner>;

/** Corner filler rendered where vertical and horizontal scrollbars intersect. */
export function ScrollAreaCorner({ className, ...props }: ScrollAreaCornerProps) {
  return <UiScrollAreaCorner {...props} className={withClasses(className, "z-20 bg-surface-2/60")} />;
}

export type ScrollAreaScrollToEndProps = ComponentProps<typeof UiScrollAreaScrollToEnd> & {
  /** Localized default label override when no children are passed. In the `messages` of `LocaleProvider`, the namespace is `scrollArea`, not `scroll-area`. */
  labels?: Partial<typeof scrollAreaMessages>;
};

/** Floating button that jumps a `stickToEnd` scroll area back to its latest content. */
export function ScrollAreaScrollToEnd({
  labels,
  className,
  children,
  ...props
}: ScrollAreaScrollToEndProps) {
  const t = useMessages("scrollArea", scrollAreaMessages, labels);

  return (
    <UiScrollAreaScrollToEnd
      {...props}
      className={withClasses(
        className,
        "absolute bottom-3 left-1/2 z-20 inline-flex h-8 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-foreground",
        CHIP,
        "opacity-0 scale-95 transition-[opacity,scale,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "data-[visible]:opacity-100 data-[visible]:scale-100",
        "hover:bg-surface-2 active:scale-(--press-scale)",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "motion-reduce:transition-none motion-reduce:scale-100 motion-reduce:active:scale-100",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <>
            <ArrowDown aria-hidden="true" className="size-3.5" />
            <span>{t("scrollToEnd")}</span>
          </>
        )
      }
    </UiScrollAreaScrollToEnd>
  );
}
