"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Pause, Play } from "lucide-react";
import { MotionConfigContext, useAnimate, useReducedMotion } from "motion/react";
import { type ComponentProps, type ReactNode, useContext, useEffect, useRef } from "react";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Default English labels for MarqueeStrip. */
export const marqueeStripMessages = {
  label: "Ticker",
  pause: "Pause ticker",
  play: "Play ticker",
};

type MarqueePrimitiveOptions = {
  paused?: boolean;
  defaultPaused?: boolean;
  still?: boolean;
  onPausedChange?: (paused: boolean, details: ChangeDetails<"press" | "input">) => void;
};

const marqueeStripPrimitive = definePrimitive({
  name: "marquee-strip",
  options: {
    paused: "boolean",
    defaultPaused: "boolean",
    still: "boolean",
    onPausedChange: "callback",
  },
  controlled: ["paused"],
  state: (options: MarqueePrimitiveOptions) => ({
    paused: options.paused ?? options.defaultPaused ?? false,
    still: Boolean(options.still),
    held: false,
  }),
  sync: (options: MarqueePrimitiveOptions) => ({
    still: Boolean(options.still),
    ...(options.paused !== undefined ? { paused: options.paused } : {}),
  }),
  api: (context) => {
    const change = createChange(context);

    // One gate for the button and an agent: under reduced motion the strip
    // is a static list with no button, so there is nothing to pause or play.
    const setPaused = (paused: boolean, event?: Event) => {
      if (context.store.get().still) {
        throw new Error("Marquee strip is static because reduced motion is on, so it cannot pause or play.");
      }
      change("paused", paused, { reason: event ? "press" : "input", event });
      return paused;
    };

    return {
      /** Stops the scroll until play is called. */
      pause: () => setPaused(true),
      /** Starts the scroll again. */
      play: () => setPaused(false),
      toggle: (event?: Event) => setPaused(!context.store.get().paused, event),
      hold: (held: boolean) => {
        if (context.store.get().held !== held) context.store.set({ held });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ paused: state.paused, still: state.still, held: state.held }),
      attrs: (state) => ({
        "data-paused": state.paused ? "" : undefined,
        "data-still": state.still ? "" : undefined,
        "data-held": state.held ? "" : undefined,
      }),
    }),
    viewport: slot({
      attrs: () => ({ "data-marquee-viewport": "" }),
      on: {
        // Hover and focus on the items hold the strip still for reading. The
        // pause button sits outside, so pressing Play starts the scroll at once.
        pointerenter: (event, { api }) => {
          if ((event as PointerEvent).pointerType !== "touch") api.hold(true);
        },
        pointerleave: (_event, { api, el }) => {
          if (!el?.contains(document.activeElement)) api.hold(false);
        },
        focusin: (_event, { api }) => api.hold(true),
        focusout: (event, { api, el }) => {
          const next = (event as FocusEvent).relatedTarget as Node | null;
          if (!next || !el?.contains(next)) api.hold(Boolean(el?.matches(":hover")));
        },
      },
    }),
    toggle: slot({
      state: (state) => ({ paused: state.paused }),
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => {
        api.toggle(event);
      },
    }),
  }),
  agent: {
    actions: ["pause", "play"],
  },
});

const {
  Root: MarqueeRoot,
  Viewport: MarqueeViewport,
  Toggle: MarqueeToggle,
} = createParts(marqueeStripPrimitive, {
  root: "div",
  viewport: "div",
  toggle: "button",
});

type TrackProps = {
  running: boolean;
  speed: number;
  direction: "left" | "right";
  gap: number;
  children: ReactNode;
};

/** The moving part: two copies side by side, the second hidden and inert. */
function MarqueeTrack({ running, speed, direction, gap, children }: TrackProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const copyRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<ReturnType<typeof animate> | null>(null);
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    const width = copyRef.current?.offsetWidth ?? 0;
    // One copy's width at `speed` px/s; 30 s when there is no layout to measure.
    const duration = width > 0 ? width / Math.max(1, speed) : 30;
    const controls = animate(
      scope.current,
      { x: direction === "left" ? ["0%", "-50%"] : ["-50%", "0%"] },
      { duration, ease: "linear", repeat: Number.POSITIVE_INFINITY },
    );
    controlsRef.current = controls;
    if (!runningRef.current) controls.pause();
    return () => {
      controls.stop();
      controlsRef.current = null;
    };
  }, [animate, scope, speed, direction]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (running) controls.play();
    else controls.pause();
  }, [running]);

  return (
    <div ref={scope} className="flex w-max will-change-transform">
      <div ref={copyRef} className="flex shrink-0 items-center" style={{ gap, paddingRight: gap }}>
        {children}
      </div>
      <div className="flex shrink-0 items-center" style={{ gap, paddingRight: gap }} aria-hidden="true" inert>
        {children}
      </div>
    </div>
  );
}

export type MarqueeStripProps = Omit<ComponentProps<"div">, "children"> & {
  /** Items to scroll; keep them short and text-like. */
  children: ReactNode;
  /** Scroll speed in CSS pixels per second. Default: 40 */
  speed?: number;
  /** Direction the items travel. Default: "left" */
  direction?: "left" | "right";
  /** Space between items in CSS pixels. Default: 32 */
  gap?: number;
  /** Controlled paused state. */
  paused?: boolean;
  /** Initial uncontrolled paused state. Default: false */
  defaultPaused?: boolean;
  /** Callback fired when the pause button or an agent pauses or plays the strip. */
  onPausedChange?: (paused: boolean, details: ChangeDetails<"press" | "input">) => void;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof marqueeStripMessages>;
};

/**
 * Restrained infinite ticker that pauses on hover and on focus within, has a
 * pause button, and lays its items out statically under reduced motion.
 */
export function MarqueeStrip({
  children,
  speed = 40,
  direction = "left",
  gap = 32,
  paused,
  defaultPaused,
  onPausedChange,
  labels,
  className,
  ...props
}: MarqueeStripProps) {
  const t = useMessages("marquee-strip", marqueeStripMessages, labels);
  const hoverCapable = useHoverCapable();
  const osReduced = Boolean(useReducedMotion());
  const { reducedMotion } = useContext(MotionConfigContext);
  // Reduced motion from the system, or forced by a MotionConfig around the strip.
  const still = osReduced || reducedMotion === "always";

  return (
    <MarqueeRoot
      aria-label={props["aria-labelledby"] ? undefined : t("label")}
      {...props}
      paused={paused}
      defaultPaused={paused === undefined ? defaultPaused : undefined}
      still={still}
      onPausedChange={onPausedChange}
      className={cn("flex w-full min-w-0 items-center gap-2 text-sm text-muted-foreground", className)}
    >
      {(state) =>
        state.still ? (
          <div className="flex min-w-0 flex-wrap items-center" style={{ columnGap: gap, rowGap: 8 }}>
            {children}
          </div>
        ) : (
          <>
            <MarqueeViewport className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
              <MarqueeTrack running={!state.paused && !state.held} speed={speed} direction={direction} gap={gap}>
                {children}
              </MarqueeTrack>
            </MarqueeViewport>
            <MarqueeToggle
              aria-label={state.paused ? t("play") : t("pause")}
              className={cn(
                "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground",
                "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                hoverCapable && "hover:bg-surface-2 hover:text-foreground",
                "active:scale-(--press-scale) motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              {state.paused ? (
                <Play className="size-3" aria-hidden="true" />
              ) : (
                <Pause className="size-3" aria-hidden="true" />
              )}
            </MarqueeToggle>
          </>
        )
      }
    </MarqueeRoot>
  );
}
