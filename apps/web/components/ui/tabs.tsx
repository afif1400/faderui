"use client";

import {
  createTabsController,
  Tabs as UiTabs,
  TabsIndicator as UiTabsIndicator,
  TabsList as UiTabsList,
  TabsPanel as UiTabsPanel,
  TabsTab as UiTabsTab,
} from "@ui-sdk/react/tabs";
import { type ComponentProps, createContext, useContext } from "react";
import { SELECTED } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createTabsController };

export type TabsVariant = "pill" | "underline";

const TabsVariantContext = createContext<TabsVariant>("pill");

export type TabsProps = ComponentProps<typeof UiTabs> & {
  /** Visual indicator style shared by the list and active marker. Default: "pill" */
  variant?: TabsVariant;
  /** Play the mechanical detent tick sound when switching tabs. Default: false */
  sound?: boolean;
};

/**
 * Animated tabbed interface built on `@ui-sdk/react/tabs`.
 * Drives a spring-gliding indicator from UI SDK's measured CSS variables and directional panel arrival.
 */
export function Tabs({
  variant = "pill",
  sound = false,
  className,
  onValueChange,
  ...props
}: TabsProps) {
  const playTick = useSound(tickSound, { enabled: sound });

  return (
    <TabsVariantContext.Provider value={variant}>
      <UiTabs
        {...props}
        onValueChange={(value, details) => {
          onValueChange?.(value, details);
          if (details.canceled) return;
          if (sound) playTick();
        }}
        className={withClasses(
          className,
          "grid w-full",
          props.orientation === "vertical"
            ? "grid-cols-[auto_minmax(0,1fr)] items-start gap-4 [&>[data-slot=tabs-panel]]:col-start-2 [&>[data-slot=tabs-panel]]:row-start-1"
            : "grid-cols-1 gap-3 [&>[data-slot=tabs-list]]:justify-self-start [&>[data-slot=tabs-panel]]:col-start-1 [&>[data-slot=tabs-panel]]:row-start-2",
        )}
      />
    </TabsVariantContext.Provider>
  );
}

export type TabsListProps = ComponentProps<typeof UiTabsList> & {
  /** Automatically render the animated active-tab `TabsIndicator`. Default: true */
  showIndicator?: boolean;
};

/** Container holding `TabsTab` triggers and the animated `TabsIndicator`. */
export function TabsList({
  showIndicator = true,
  className,
  children,
  ...props
}: TabsListProps) {
  const variant = useContext(TabsVariantContext);

  return (
    <UiTabsList
      {...props}
      className={withClasses(
        className,
        "relative inline-flex shrink-0 items-center",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        // A tall pill would clip the first and last tabs, so a vertical pill list uses a 24 px curve.
        variant === "pill" &&
          "rounded-full border border-border bg-surface-2 p-1 gap-0.5 data-[orientation=vertical]:rounded-3xl",
        variant === "underline" &&
          "border-b border-border gap-1 data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-r",
      )}
    >
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {showIndicator ? <TabsIndicator /> : null}
        </>
      )}
    </UiTabsList>
  );
}

export type TabsTabProps = ComponentProps<typeof UiTabsTab>;

/** Individual tab trigger inside `TabsList`. */
export function TabsTab({ className, ...props }: TabsTabProps) {
  const variant = useContext(TabsVariantContext);

  return (
    <UiTabsTab
      {...props}
      className={withClasses(
        className,
        "relative z-10 inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground",
        "transition-colors duration-150 ease-[var(--ease-fader-out)]",
        "hover:text-foreground data-[selected]:text-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40",
        variant === "pill" ? "h-8 rounded-full px-3.5 text-sm" : "h-9 px-3 text-sm",
      )}
    />
  );
}

export type TabsIndicatorProps = ComponentProps<typeof UiTabsIndicator>;

/** Spring-gliding active tab marker measured by UI SDK's `--active-tab-*` variables. */
export function TabsIndicator({ className, ...props }: TabsIndicatorProps) {
  const variant = useContext(TabsVariantContext);

  return (
    <UiTabsIndicator
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute z-0 opacity-0 data-[visible]:opacity-100",
        "transition-[translate,width,height,opacity] duration-[var(--spring-layout-duration)] ease-[var(--spring-layout)]",
        "data-[activation-direction=none]:transition-none motion-reduce:transition-none",
        variant === "pill" &&
          `left-0 top-0 rounded-full [translate:var(--active-tab-left,0px)_var(--active-tab-top,0px)] [width:var(--active-tab-width,0px)] [height:var(--active-tab-height,0px)] ${SELECTED}`,
        variant === "underline" &&
          "left-0 bottom-[-1px] h-0.5 rounded-full bg-fader-accent [translate:var(--active-tab-left,0px)_0] [width:var(--active-tab-width,0px)] data-[orientation=vertical]:bottom-auto data-[orientation=vertical]:left-auto data-[orientation=vertical]:top-0 data-[orientation=vertical]:right-[-1px] data-[orientation=vertical]:w-0.5 data-[orientation=vertical]:[translate:0_var(--active-tab-top,0px)] data-[orientation=vertical]:[height:var(--active-tab-height,0px)]",
      )}
    />
  );
}

export type TabsPanelProps = ComponentProps<typeof UiTabsPanel>;

/** Content panel displayed for its matching `TabsTab` value. */
export function TabsPanel({ className, ...props }: TabsPanelProps) {
  return (
    <UiTabsPanel
      {...props}
      className={withClasses(
        className,
        "w-full rounded-xl outline-none",
        "[translate:0_0] transition-[opacity,translate] duration-200 ease-[var(--ease-fader-out)]",
        "data-starting-style:opacity-0 data-starting-style:[translate:0_4px]",
        "data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-100 motion-reduce:[translate:0_0]!",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    />
  );
}
