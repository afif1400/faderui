"use client";

import {
  SegmentedControl as UiSegmentedControl,
  SegmentedControlIndicator as UiSegmentedControlIndicator,
  SegmentedControlItem as UiSegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { type ComponentProps, createContext, useContext } from "react";
import { SELECTED } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export type SegmentedControlSize = "sm" | "md" | "lg";

const SegmentedControlSizeContext = createContext<SegmentedControlSize>("md");

// The tray is the control, so its outer height follows the shared control scale: 32 / 36 /
// 44 px. A 1px border and 1px padding leave each segment 4px shorter than the tray. Tray,
// segments, and indicator are all pills, so their ends stay concentric. Segment padding keeps
// the first and last labels 14 / 16 / 20 px from the tray's outer edge.
const ITEM_SIZE_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "h-7 rounded-full px-3 text-xs",
  md: "h-8 rounded-full px-3.5 text-sm",
  lg: "h-10 rounded-full px-4.5 text-sm",
};

export type SegmentedControlProps<T extends string = string> = Omit<
  ComponentProps<typeof UiSegmentedControl<T>>,
  "controller" | "debug"
> & {
  /** Height and text density shared by all segments. Default: "md" */
  size?: SegmentedControlSize;
  /** Automatically render the spring-gliding active indicator behind items. Default: true */
  showIndicator?: boolean;
  /** Slide the indicator to follow hovered segments before returning on pointer leave. Default: false */
  followHover?: boolean;
  /** Play the mechanical detent tick sound when the selected segment changes. Default: false */
  sound?: boolean;
};

/**
 * Animated segmented radio selector isolating UI SDK's experimental segmented control behind Fader UI props.
 * Glides its active pill on Fader UI's layout spring and snaps cleanly under reduced motion.
 */
export function SegmentedControl<T extends string = string>({
  size = "md",
  showIndicator = true,
  followHover = false,
  sound = false,
  className,
  onValueChange,
  children,
  ...props
}: SegmentedControlProps<T>) {
  const playTick = useSound(tickSound, { enabled: sound });

  return (
    <SegmentedControlSizeContext.Provider value={size}>
      <UiSegmentedControl<T>
        {...(props as ComponentProps<typeof UiSegmentedControl<T>>)}
        onValueChange={(value, details) => {
          (onValueChange as ((v: T | null, d: typeof details) => void) | undefined)?.(
            value,
            details,
          );
          if (details.canceled) return;
          if (sound) playTick();
        }}
        // Upright, a full pill would round to half the tray's width and cut the first and last
        // segments, so a vertical tray takes rounded-2xl, which stays outside the segments' ends.
        className={withClasses(
          className,
          "relative isolate inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-surface-2 p-px",
          "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-2xl",
          "data-[disabled]:opacity-50",
        )}
      >
        {(state) => (
          <>
            {showIndicator ? <SegmentedControlIndicator followHover={followHover} /> : null}
            {typeof children === "function" ? children(state) : children}
          </>
        )}
      </UiSegmentedControl>
    </SegmentedControlSizeContext.Provider>
  );
}

export type SegmentedControlItemProps = ComponentProps<typeof UiSegmentedControlItem>;

/** Selectable segment button inside `SegmentedControl`. */
export function SegmentedControlItem({ className, ...props }: SegmentedControlItemProps) {
  const size = useContext(SegmentedControlSizeContext);

  return (
    <UiSegmentedControlItem
      {...props}
      className={withClasses(
        className,
        "relative z-10 inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground",
        "transition-[color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:text-foreground data-[checked]:text-foreground",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-40 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40",
        ITEM_SIZE_CLASSES[size],
      )}
    />
  );
}

export type SegmentedControlIndicatorProps = ComponentProps<typeof UiSegmentedControlIndicator>;

/** GPU-isolated sliding pill indicator positioned from UI SDK's measured segment variables. */
export function SegmentedControlIndicator({
  className,
  ...props
}: SegmentedControlIndicatorProps) {
  return (
    <UiSegmentedControlIndicator
      {...props}
      className={withClasses(
        className,
        SELECTED,
        "pointer-events-none absolute top-0 left-0 z-0 rounded-full opacity-0 data-[visible]:opacity-100",
        "[translate:var(--segmented-control-indicator-left,0px)_var(--segmented-control-indicator-top,0px)]",
        "[width:var(--segmented-control-indicator-width,0px)] [height:var(--segmented-control-indicator-height,0px)]",
        "transition-[translate,width,height,opacity] duration-[var(--spring-layout-duration)] ease-[var(--spring-layout)]",
        "data-[activation-direction=none]:transition-none motion-reduce:transition-none",
      )}
    />
  );
}
