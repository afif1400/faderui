"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { RotateCw } from "lucide-react";
import { motion, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { type ComponentProps, type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SPRING_PANEL } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for FlipCard. */
export const flipCardMessages = {
  roleDescription: "flip card",
  showBack: "Show back",
  showFront: "Show front",
  showingFront: "Showing front",
  showingBack: "Showing back",
};

/** Which side of the card faces the reader. */
export type FlipCardSide = "front" | "back";

/** The axis the card turns on: "y" turns it like a page, "x" like a flap. */
export type FlipCardAxis = "x" | "y";

type FlipReason = "trigger-press" | "item-press" | "imperative";

type FlipCardPrimitiveOptions = {
  side?: FlipCardSide;
  defaultSide?: FlipCardSide;
  disabled?: boolean;
  onSideChange?: (side: FlipCardSide, details: ChangeDetails<FlipReason>) => void;
};

/** Content a press on the card itself leaves alone, so it can still be used or selected. */
const INTERACTIVE = "a,button,input,select,textarea,label,summary,[role=button],[role=link],[contenteditable=true]";

const flipCardPrimitive = definePrimitive({
  name: "flip-card",
  options: {
    side: "string",
    defaultSide: "string",
    disabled: "boolean",
    onSideChange: "callback",
  },
  controlled: ["side", "disabled"],
  state: (options: FlipCardPrimitiveOptions) => ({
    side: (options.side ?? options.defaultSide ?? "front") as FlipCardSide,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: FlipCardPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.side !== undefined ? { side: options.side } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    // The one path every turn takes, from a button, a press on the card or an agent.
    const turnTo = (side: FlipCardSide, reason: FlipReason, event?: Event) => {
      if (context.options().disabled) throw new Error("Flip card is disabled.");
      if (side !== "front" && side !== "back") {
        throw new Error(`Flip card shows "front" or "back", not ${JSON.stringify(side)}.`);
      }
      if (context.store.get().side === side) return true;
      return change("side", side, { reason, event });
    };
    return {
      /** Shows the given side. */
      setSide: (side: FlipCardSide) => turnTo(side, "imperative"),
      /** Turns the card over to its other side. */
      flip: (reason: FlipReason = "imperative", event?: Event) =>
        turnTo(context.store.get().side === "front" ? "back" : "front", reason, event),
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ side: state.side, disabled: state.disabled }),
      attrs: (state) => ({
        "data-side": state.side,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    face: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (state, { props }) => ({
        "data-face": props.value,
        "data-shown": state.side === props.value ? "" : undefined,
      }),
      on: {
        // A press on the card's own surface turns it too; the turn button is
        // the way in for the keyboard and screen readers.
        click: (event, { api, el, store }) => {
          const target = event.target as Element | null;
          if (!el || !target || target.closest(INTERACTIVE)) return;
          if (!el.closest("[data-flip-press]") || store.get().disabled) return;
          if (String(window.getSelection?.() ?? "").length > 0) return;
          api.flip("item-press", event);
        },
      },
    }),
    turn: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.disabled ? "true" : undefined,
      }),
      press: ({ api, store }, event) => {
        if (store.get().disabled) return;
        api.flip("trigger-press", event);
      },
    }),
  }),
  agent: { actions: ["setSide", "flip"] },
});

const {
  Root: FlipRoot,
  Face: FlipFace,
  Turn: FlipTurn,
} = createParts(flipCardPrimitive, { root: "div", face: "div", turn: "button" });

export type FlipCardProps = Omit<ComponentProps<"div">, "children" | "defaultValue"> & {
  /** What the card shows first. */
  front: ReactNode;
  /** What the card shows once it is turned over. */
  back: ReactNode;
  /** Name of the card for screen readers and agents. Pass `aria-label` or `aria-labelledby` instead when it is named elsewhere. */
  label?: string;
  /** Controlled side. */
  side?: FlipCardSide;
  /** Side shown first when uncontrolled. Default: "front" */
  defaultSide?: FlipCardSide;
  /** Runs when the card wants to turn; `details.cancel()` stops it. `details.reason` is "trigger-press" for the turn button, "item-press" for a press on the card, and "imperative" for an agent. */
  onSideChange?: (side: FlipCardSide, details: ChangeDetails<FlipReason>) => void;
  /** "y" turns the card like a page, "x" like a flap. Default: "y" */
  axis?: FlipCardAxis;
  /** A press anywhere on the card that is not a link, button or field turns it too. Default: true */
  flipOnCardPress?: boolean;
  /** Stops people and agents from turning the card. Default: false */
  disabled?: boolean;
  /** Play a soft tick when a person turns the card. Default: false */
  sound?: boolean;
  /** Classes for both faces, such as a padding or a background. */
  faceClassName?: string;
  /** Localized label overrides. */
  labels?: Partial<typeof flipCardMessages>;
};

/**
 * A card with two sides that turns over on a spring, by a press or the
 * keyboard, around either axis. The hidden side is inert, focus follows the
 * turn, and the card is as tall as its taller side so nothing jumps.
 */
export function FlipCard({
  front,
  back,
  label,
  side: sideProp,
  defaultSide = "front",
  onSideChange,
  axis = "y",
  flipOnCardPress = true,
  disabled = false,
  sound = false,
  faceClassName,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: FlipCardProps) {
  const t = useMessages("flip-card", flipCardMessages, labels);
  // A person's request waits here until the side really changes, so a refused
  // change plays no sound.
  const heardRef = useRef(0);

  return (
    <FlipRoot
      {...props}
      side={sideProp}
      defaultSide={sideProp === undefined ? defaultSide : undefined}
      disabled={disabled}
      onSideChange={(next, details) => {
        onSideChange?.(next, details);
        if (!details.canceled && details.source !== "agent") heardRef.current = performance.now();
      }}
      aria-label={ariaLabel ?? label}
      aria-roledescription={t("roleDescription")}
      data-axis={axis}
      data-flip-press={flipOnCardPress && !disabled ? "" : undefined}
      className={cn("group/flip relative isolate w-full [perspective:1400px]", disabled && "opacity-60", className)}
    >
      {(state) => (
        <FlipBody
          side={state.side}
          disabled={state.disabled}
          front={front}
          back={back}
          axis={axis}
          pressable={flipOnCardPress}
          sound={sound}
          heardRef={heardRef}
          faceClassName={faceClassName}
          t={t}
        />
      )}
    </FlipRoot>
  );
}

function FlipBody({
  side,
  disabled,
  front,
  back,
  axis,
  pressable,
  sound,
  heardRef,
  faceClassName,
  t,
}: {
  side: FlipCardSide;
  disabled: boolean;
  front: ReactNode;
  back: ReactNode;
  axis: FlipCardAxis;
  pressable: boolean;
  sound: boolean;
  heardRef: RefObject<number>;
  faceClassName?: string;
  t: (key: keyof typeof flipCardMessages) => string;
}) {
  const { reduced } = useMotionPresets();
  const playTick = useSound(tickSound, { enabled: sound });
  const bodyRef = useRef<HTMLDivElement>(null);
  // Each turn keeps going the same way, so the card never spins back on itself.
  const turnsRef = useRef(side === "back" ? 1 : 0);
  const angle = useSpring(turnsRef.current * 180, SPRING_PANEL);
  // The side turned toward the reader right now; it swaps as the card stands on its edge.
  const [facing, setFacing] = useState(side);
  useMotionValueEvent(angle, "change", (deg) => setFacing(Math.abs(Math.round(deg / 180)) % 2 === 1 ? "back" : "front"));
  const [announcement, setAnnouncement] = useState("");
  const lastSide = useRef(side);

  useEffect(() => {
    if ((turnsRef.current % 2 === 1 ? "back" : "front") !== side) turnsRef.current += 1;
    if (reduced) angle.jump(turnsRef.current * 180);
    else angle.set(turnsRef.current * 180);
  }, [side, reduced, angle]);

  useLayoutEffect(() => {
    if (lastSide.current === side) return;
    lastSide.current = side;
    if (performance.now() - heardRef.current < 1000) {
      heardRef.current = 0;
      playTick({ pitch: side === "back" ? 1.06 : 0.94 });
    }
    setAnnouncement(side === "back" ? t("showingBack") : t("showingFront"));
    // Focus never stays on the side that just went inert.
    const active = document.activeElement;
    const hidden = bodyRef.current?.querySelector(`[data-face]:not([data-face="${side}"])`);
    if (active instanceof HTMLElement && hidden?.contains(active)) {
      bodyRef.current?.querySelector<HTMLElement>(`[data-face="${side}"] [data-flip-turn]`)?.focus();
    }
  }, [side, heardRef, playTick, t]);

  const shade = useTransform(angle, (deg) => Math.abs(Math.sin((deg * Math.PI) / 180)) * 0.28);
  const lift = useTransform(angle, (deg) => 1 - Math.abs(Math.sin((deg * Math.PI) / 180)) * 0.35);
  const rotate = axis === "y" ? { rotateY: angle } : { rotateX: angle };
  const backTurn = axis === "y" ? "rotateY(180deg)" : "rotateX(180deg)";
  const faces: [FlipCardSide, ReactNode][] = [
    ["front", front],
    ["back", back],
  ];

  return (
    <>
      {/* The shadow under the card narrows as the card stands on its edge. */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 -bottom-1 -z-10 h-4 rounded-full bg-black/10 blur-md dark:bg-black/35"
        style={reduced ? undefined : axis === "y" ? { scaleX: lift } : { scaleY: lift, opacity: lift }}
      />
      <motion.div ref={bodyRef} className="grid h-full [transform-style:preserve-3d]" style={reduced ? undefined : rotate}>
        {faces.map(([face, content]) => {
          const visible = side === face;
          return (
            <FlipFace
              key={face}
              value={face}
              inert={!visible}
              className={cn(
                "relative [grid-area:1/1] overflow-hidden rounded-2xl border border-border bg-card p-5 pr-14 text-card-foreground shadow-xs",
                "[backface-visibility:hidden] [-webkit-backface-visibility:hidden]",
                pressable && !disabled && "cursor-pointer",
                // Under reduced motion the sides cross-fade in place.
                reduced && "transition-opacity duration-200",
                reduced && !visible && "opacity-0",
                // Do not lean on backface-visibility alone. Opacity, not visibility, so focus can move here mid-turn.
                !reduced && facing !== face && "opacity-0",
                faceClassName,
              )}
              style={reduced || face === "front" ? undefined : { transform: backTurn }}
            >
              {content}
              <FlipTurn
                value={face}
                data-flip-turn=""
                aria-label={face === "front" ? t("showBack") : t("showFront")}
                className={cn(
                  "absolute top-3 right-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                  CHIP,
                  "transition-[color,background-color,border-color,scale] duration-150 ease-[var(--ease-fader-out)]",
                  "hover:border-border-strong hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
                )}
              >
                <RotateCw aria-hidden="true" className={cn("size-3.5", axis === "x" && "rotate-90")} />
              </FlipTurn>
              {/* Light falls off the face as it turns edge-on. */}
              {reduced ? null : (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[inherit] bg-black"
                  style={{ opacity: shade }}
                />
              )}
            </FlipFace>
          );
        })}
      </motion.div>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
