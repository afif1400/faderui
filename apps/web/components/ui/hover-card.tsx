"use client";

import {
  createHoverCardController,
  HoverCard as UiHoverCard,
  HoverCardArrow as UiHoverCardArrow,
  HoverCardContent as UiHoverCardContent,
  HoverCardTrigger as UiHoverCardTrigger,
} from "@ui-sdk/react/hover-card";
import { type ComponentProps, createContext, useCallback, useContext, useState } from "react";
import { mergeRefs } from "@/lib/merge-refs";
import {
  type OpenChange,
  POPUP_MOTION_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { withClasses } from "@/lib/with-classes";

export { createHoverCardController };

const HOVER_CARD_CONTENT = '[data-slot="hover-card-content"]';

type HoverCardMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const HoverCardMotionContext = createContext<HoverCardMotionContextValue | null>(null);

export type HoverCardProps = ComponentProps<typeof UiHoverCard>;

/**
 * Animated preview card built on `@ui-sdk/react/hover-card`.
 * Opens after hovering or focusing a link without altering its normal navigation.
 */
export function HoverCard({
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: HoverCardProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;

  const panel = usePanelMotion(resolvedOpen, { panel: HOVER_CARD_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, HOVER_CARD_CONTENT);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<HoverCardProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  return (
    <HoverCardMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiHoverCard
        {...props}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiHoverCard>
    </HoverCardMotionContext.Provider>
  );
}

export type HoverCardTriggerProps = ComponentProps<typeof UiHoverCardTrigger>;

/** Link trigger that previews its destination in `HoverCardContent` on hover or focus. */
export function HoverCardTrigger({ className, ...props }: HoverCardTriggerProps) {
  return (
    <UiHoverCardTrigger
      {...props}
      className={
        props.render
          ? className
          : withClasses(
              className,
              "inline-flex items-center gap-1 font-medium text-foreground underline decoration-border-strong underline-offset-4",
              "transition-colors duration-150 ease-[var(--ease-fader-out)] hover:decoration-fader-accent",
              "focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            )
      }
    />
  );
}

export type HoverCardContentProps<Payload = unknown> = Omit<
  ComponentProps<typeof UiHoverCardContent<Payload>>,
  "sideOffset"
> & {
  /**
   * Gap between the trigger and the card, in pixels.
   * @defaultValue 8
   */
  sideOffset?: number;
};

/** Positioned preview card with directional popup spring, blur clear, and reduced-motion fade. */
export function HoverCardContent<Payload = unknown>({
  sideOffset = 8,
  className,
  ref,
  ...props
}: HoverCardContentProps<Payload>) {
  const motion = useContext(HoverCardMotionContext);

  return (
    <UiHoverCardContent<Payload>
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        POPUP_MOTION_CLASS,
        "z-50 w-76 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-[0_16px_40px_-14px_rgb(0_0_0/0.24)] outline-none",
      )}
    />
  );
}

export type HoverCardArrowProps = ComponentProps<typeof UiHoverCardArrow>;

/** Directional pointer arrow anchored to the active edge of `HoverCardContent`. */
export function HoverCardArrow({ className, ...props }: HoverCardArrowProps) {
  return (
    <UiHoverCardArrow
      {...props}
      className={withClasses(
        className,
        "pointer-events-none size-2.5 rotate-45 border border-border bg-popover",
        "data-[side=bottom]:-top-[5px] data-[side=bottom]:border-r-0 data-[side=bottom]:border-b-0",
        "data-[side=top]:-bottom-[5px] data-[side=top]:border-t-0 data-[side=top]:border-l-0",
        "data-[side=left]:-right-[5px] data-[side=left]:border-b-0 data-[side=left]:border-l-0",
        "data-[side=right]:-left-[5px] data-[side=right]:border-t-0 data-[side=right]:border-r-0",
      )}
    />
  );
}
