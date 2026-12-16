"use client";

import {
  Accordion as UiAccordion,
  AccordionHeader as UiAccordionHeader,
  AccordionItem as UiAccordionItem,
  AccordionPanel as UiAccordionPanel,
  AccordionTrigger as UiAccordionTrigger,
  createAccordionController,
} from "@ui-sdk/react/accordion";
import { ChevronDown } from "lucide-react";
import { type ComponentProps, createContext, type KeyboardEvent, useContext } from "react";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createAccordionController };

export type AccordionVariant = "bordered" | "separated" | "flush";

const AccordionVariantContext = createContext<AccordionVariant>("bordered");

export type AccordionProps<T extends string = string> = ComponentProps<typeof UiAccordion<T>> & {
  /** Visual framing applied to the accordion container and its items. Default: "bordered" */
  variant?: AccordionVariant;
  /** Play subtle tactile tick audio when items expand or collapse. Default: false */
  sound?: boolean;
};

/**
 * Animated single- or multi-expand accordion built on `@ui-sdk/react/accordion`.
 * Animates panel height and opacity on Fader UI's accordion spring, rotates its chevron,
 * supports arrow-key roving focus across triggers, and honors reduced motion and the Speed fader.
 */
export function Accordion<T extends string = string>({
  variant = "bordered",
  sound = false,
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: AccordionProps<T>) {
  const playTick = useSound(tickSound, { enabled: sound });

  return (
    <AccordionVariantContext.Provider value={variant}>
      <UiAccordion<T>
        {...(props as ComponentProps<typeof UiAccordion<T>>)}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onValueChange={(next, details) => {
          (onValueChange as ((v: T[], d: typeof details) => void) | undefined)?.(next, details);
          if (details.canceled) return;
          if (sound) {
            playTick({ pitch: next.length > 0 ? 1.06 : 0.92 });
          }
        }}
        className={withClasses(
          className,
          "flex w-full flex-col",
          variant === "bordered" && "divide-y divide-border overflow-hidden rounded-xl border border-border bg-card",
          variant === "separated" && "gap-2",
          variant === "flush" && "divide-y divide-border",
          "data-[disabled]:opacity-60",
        )}
      />
    </AccordionVariantContext.Provider>
  );
}

export type AccordionItemProps = ComponentProps<typeof UiAccordionItem>;

/** Individual collapsible section inside `Accordion`. */
export function AccordionItem({ className, ...props }: AccordionItemProps) {
  const variant = useContext(AccordionVariantContext);

  return (
    <UiAccordionItem
      {...props}
      className={withClasses(
        className,
        "group/accordion-item",
        variant === "separated" && "overflow-hidden rounded-xl border border-border bg-card",
      )}
    />
  );
}

export type AccordionHeaderProps = ComponentProps<typeof UiAccordionHeader>;

/** Semantic heading element (`h3` by default) wrapping `AccordionTrigger`. */
export function AccordionHeader({ className, ...props }: AccordionHeaderProps) {
  return <UiAccordionHeader {...props} className={withClasses(className, "m-0 flex font-sans")} />;
}

export type AccordionTriggerProps = ComponentProps<typeof UiAccordionTrigger> & {
  /** Automatically render the rotating chevron indicator on the trailing edge. Default: true */
  showIndicator?: boolean;
};

/** Interactive heading button that expands or collapses its matching `AccordionPanel`. */
export function AccordionTrigger({
  showIndicator = true,
  className,
  children,
  onKeyDown,
  ...props
}: AccordionTriggerProps) {
  const variant = useContext(AccordionVariantContext);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    const trigger = event.currentTarget;
    const root = trigger.closest<HTMLElement>('[data-slot="accordion"]');
    if (!root) return;

    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]'),
    ).filter((el) => el.closest('[data-slot="accordion"]') === root && !el.disabled);

    const currentIndex = triggers.indexOf(trigger);
    if (currentIndex === -1 || triggers.length < 2) return;

    let nextIndex = currentIndex;
    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % triggers.length;
    else if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + triggers.length) % triggers.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = triggers.length - 1;

    event.preventDefault();
    triggers[nextIndex]?.focus();
  }

  return (
    <UiAccordionTrigger
      {...props}
      onKeyDown={handleKeyDown}
      className={withClasses(
        className,
        "group/trigger flex flex-1 cursor-pointer select-none items-center justify-between gap-3 text-left text-sm font-medium text-foreground",
        "transition-colors duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2/60",
        "focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:text-muted-foreground data-[disabled]:hover:bg-transparent",
        variant === "flush" ? "px-1 py-3.5" : "px-4 py-3.5",
      )}
    >
      {(state) => (
        <>
          <span className="flex-1">
            {typeof children === "function" ? children(state) : children}
          </span>
          {showIndicator ? (
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground",
                "transition-[rotate,color] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
                "group-data-[open]/trigger:rotate-180 group-data-[open]/trigger:text-foreground",
                "motion-reduce:transition-none",
              )}
            />
          ) : null}
        </>
      )}
    </UiAccordionTrigger>
  );
}

export type AccordionPanelProps = ComponentProps<typeof UiAccordionPanel>;

/** Animated content region revealed by its sibling `AccordionTrigger`. */
export function AccordionPanel({ className, children, ...props }: AccordionPanelProps) {
  const variant = useContext(AccordionVariantContext);

  return (
    <UiAccordionPanel
      {...props}
      className={withClasses(
        className,
        "h-(--accordion-panel-height) overflow-hidden text-sm leading-relaxed text-muted-foreground opacity-100",
        "transition-[height,opacity] duration-[var(--accordion-spring-duration)] ease-[var(--accordion-spring)]",
        "data-starting-style:h-0 data-starting-style:opacity-0",
        "data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-[var(--accordion-exit-ms)] data-ending-style:ease-[var(--ease-fader-out)]",
        "motion-reduce:transition-none",
        variant === "flush" ? "px-1" : "px-4",
      )}
    >
      {typeof children === "function"
        ? (state) => <div className="pt-0.5 pb-4">{children(state)}</div>
        : <div className="pt-0.5 pb-4">{children}</div>}
    </UiAccordionPanel>
  );
}
