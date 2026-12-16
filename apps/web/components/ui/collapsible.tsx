"use client";

import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
  createCollapsibleController,
} from "@ui-sdk/react/collapsible";
import { ChevronDown } from "lucide-react";
import { type ComponentProps, createContext, useContext } from "react";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createCollapsibleController };

export type CollapsibleVariant = "card" | "plain";

const CollapsibleVariantContext = createContext<CollapsibleVariant>("card");

export type CollapsibleProps = ComponentProps<typeof UiCollapsible> & {
  /** Visual framing applied to the collapsible container. Default: "card" */
  variant?: CollapsibleVariant;
  /** Play subtle tactile tick audio when opening or closing the panel. Default: false */
  sound?: boolean;
};

/**
 * Single animated disclosure panel built on `@ui-sdk/react/collapsible`.
 * Animates measured panel height and opacity on Fader UI's accordion spring while honoring
 * reduced motion and the Speed fader.
 */
export function Collapsible({
  variant = "card",
  sound = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
  ...props
}: CollapsibleProps) {
  const playTick = useSound(tickSound, { enabled: sound });

  return (
    <CollapsibleVariantContext.Provider value={variant}>
      <UiCollapsible
        {...props}
        open={open}
        defaultOpen={open === undefined ? defaultOpen : undefined}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (details.canceled) return;
          if (sound) {
            playTick({ pitch: next ? 1.08 : 0.92 });
          }
        }}
        className={withClasses(
          className,
          "flex w-full flex-col",
          variant === "card" && "overflow-hidden rounded-xl border border-border bg-card",
          "data-[disabled]:opacity-60",
        )}
      />
    </CollapsibleVariantContext.Provider>
  );
}

export type CollapsibleTriggerProps = ComponentProps<typeof UiCollapsibleTrigger> & {
  /** Automatically render the rotating chevron indicator on the trailing edge. Default: true */
  showIndicator?: boolean;
};

/** Button that toggles its paired `CollapsiblePanel`. */
export function CollapsibleTrigger({
  showIndicator = true,
  className,
  children,
  ...props
}: CollapsibleTriggerProps) {
  const variant = useContext(CollapsibleVariantContext);

  return (
    <UiCollapsibleTrigger
      {...props}
      className={withClasses(
        className,
        "group/collapsible-trigger flex w-full cursor-pointer select-none items-center justify-between gap-3 text-left text-sm font-medium text-foreground",
        "transition-[background-color,color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:text-muted-foreground data-[disabled]:hover:bg-transparent",
        // The plain trigger is a full-width row that can hold two lines, so it keeps the 8 px row corner.
        variant === "card"
          ? "px-4 py-3 hover:bg-surface-2/60"
          : "rounded-lg px-2.5 py-2 hover:bg-surface-2/70 active:scale-(--press-scale) motion-reduce:active:scale-100",
      )}
    >
      {(state) => (
        <>
          <span className="flex flex-1 items-center gap-2">
            {typeof children === "function" ? children(state) : children}
          </span>
          {showIndicator ? (
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground",
                "transition-[rotate,color] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
                "group-data-[open]/collapsible-trigger:rotate-180 group-data-[open]/collapsible-trigger:text-foreground",
                "motion-reduce:transition-none",
              )}
            />
          ) : null}
        </>
      )}
    </UiCollapsibleTrigger>
  );
}

export type CollapsiblePanelProps = ComponentProps<typeof UiCollapsiblePanel>;

/** Collapsible content panel animated via UI SDK's `--collapsible-panel-height`. */
export function CollapsiblePanel({ className, children, ...props }: CollapsiblePanelProps) {
  const variant = useContext(CollapsibleVariantContext);

  return (
    <UiCollapsiblePanel
      {...props}
      className={withClasses(
        className,
        "h-(--collapsible-panel-height) overflow-hidden text-sm leading-relaxed text-muted-foreground opacity-100",
        "transition-[height,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
        "data-starting-style:h-0 data-starting-style:opacity-0",
        "data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-[var(--accordion-exit-ms)] data-ending-style:ease-[var(--ease-fader-out)]",
        "motion-reduce:transition-none",
        variant === "card" && "border-t border-border/70 px-4 data-starting-style:border-t-transparent",
        variant === "plain" && "px-2.5",
      )}
    >
      {typeof children === "function"
        ? (state) => <div className="pt-3 pb-3.5">{children(state)}</div>
        : <div className="pt-3 pb-3.5">{children}</div>}
    </UiCollapsiblePanel>
  );
}
