"use client";

import { type ChangeDetails, definePrimitive, dispatch } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { X } from "lucide-react";
import { motion } from "motion/react";
import { type ComponentProps, useRef, useState, useSyncExternalStore } from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { EASE_OUT, POPUP_EXIT_MS } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { popOutSound } from "@/lib/sounds/pop-out";
import { cn } from "@/lib/utils";

/** Default English labels for Badge. */
export const badgeMessages = {
  remove: "Remove",
};

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "destructive";
export type BadgeVariant = "soft" | "solid" | "outline";
export type BadgeSize = "sm" | "md";

type BadgeReason = "close-press" | "imperative";
/** What `onRemove` receives; `cancel()` keeps the badge. */
export type BadgeRemoveDetails = ChangeDetails<BadgeReason>;

type BadgePrimitiveOptions = {
  count?: number;
  tone: BadgeTone;
  removable: boolean;
  onRemove?: (value: undefined, details: BadgeRemoveDetails) => void;
};

const defineBadge = (actions: "remove"[]) =>
  definePrimitive({
    name: "badge",
    options: { count: "number", tone: "string", removable: "boolean", onRemove: "callback" },
    controlled: ["count", "tone", "removable"],
    state: (options: BadgePrimitiveOptions) => ({
      count: options.count ?? null,
      tone: options.tone,
      removable: options.removable,
      removed: false,
    }),
    sync: (options: BadgePrimitiveOptions) => ({
      count: options.count ?? null,
      tone: options.tone,
      removable: options.removable,
    }),
    api: (context) => ({
      /** Takes the badge off the page. */
      remove: (event?: Event) => {
        if (context.store.get().removed) throw new Error("This badge is already removed.");
        const canceled = dispatch(context, "onRemove", undefined, {
          reason: event ? "close-press" : "imperative",
          event,
        });
        if (canceled) throw new Error("The app kept this badge.");
        context.store.set({ removed: true });
      },
    }),
    slots: (slot) => ({
      root: slot({
        state: (state) => ({ count: state.count, removed: state.removed, removable: state.removable }),
        attrs: (state) => ({
          "data-tone": state.tone,
          "data-removed": state.removed ? "" : undefined,
        }),
      }),
      label: slot({
        attrs: (_state, part) => ({ id: `${part.id}-label` }),
      }),
      remove: slot({
        // Named "Remove" plus the badge's own label, so ten badges are ten names.
        attrs: (_state, part) => ({
          type: "button",
          id: `${part.id}-remove`,
          "aria-labelledby": `${part.id}-remove ${part.id}-label`,
        }),
        press: ({ api }, event) => {
          try {
            api.remove(event);
          } catch {
            // Kept by the app, or a second press while it leaves. The reason is for an agent.
          }
        },
      }),
    }),
    agent: { actions },
  });

const BADGE_TAGS = { root: "span", label: "span", remove: "button" } as const;

// UI SDK fixes a primitive's actions when it is defined. So there are two that
// differ in nothing else, and an agent is only offered a removal that can happen.
const FixedBadge = createParts(defineBadge([]), BADGE_TAGS);
const RemovableBadge = createParts(defineBadge(["remove"]), BADGE_TAGS);

// A tone's text leans toward the page's text color, so thin type keeps its contrast on a tint.
const TEXT_CLASSES: Record<BadgeTone, string> = {
  neutral: "text-foreground",
  info: "text-[color-mix(in_oklab,var(--sky)_82%,var(--foreground))]",
  success: "text-[color-mix(in_oklab,var(--success)_82%,var(--foreground))]",
  warning: "text-[color-mix(in_oklab,var(--warning)_58%,var(--foreground))]",
  destructive: "text-[color-mix(in_oklab,var(--destructive)_82%,var(--foreground))]",
};

const VARIANT_CLASSES: Record<BadgeVariant, Record<BadgeTone, string>> = {
  soft: {
    neutral: "border-transparent bg-surface-3",
    info: "border-transparent bg-[color-mix(in_oklab,var(--sky)_12%,var(--card))]",
    success: "border-transparent bg-[color-mix(in_oklab,var(--success)_12%,var(--card))]",
    warning: "border-transparent bg-[color-mix(in_oklab,var(--warning)_18%,var(--card))]",
    destructive: "border-transparent bg-[color-mix(in_oklab,var(--destructive)_12%,var(--card))]",
  },
  solid: {
    neutral: "border-transparent bg-primary text-primary-foreground",
    info: "border-transparent bg-sky text-background",
    success: "border-transparent bg-success text-background",
    // The warning token is the same light amber on both themes, so its text is dark on both.
    warning: "border-transparent bg-warning text-black",
    destructive: "border-transparent bg-destructive text-background",
  },
  outline: {
    neutral: "border-border-strong bg-card",
    info: "border-sky/40 bg-card",
    success: "border-success/40 bg-card",
    warning: "border-warning/60 bg-card",
    destructive: "border-destructive/40 bg-card",
  },
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "h-5 gap-1 px-2 text-[11px]",
  md: "h-6 gap-1.5 px-2.5 text-xs",
};

/** Width of one digit column of `RollingCounter`, em. */
const DIGIT_EM = 0.65;

const noStore = () => () => {};

/** False on the server and for the first client render, which have to match. */
const useHydrated = () =>
  useSyncExternalStore(
    noStore,
    () => true,
    () => false,
  );

/** What a badge of no width still takes up: its two borders and the row's gap. */
function spaceLeftBy(el: HTMLElement) {
  const gap = el.parentElement ? Number.parseFloat(getComputedStyle(el.parentElement).columnGap) || 0 : 0;
  return gap + el.offsetWidth - el.clientWidth;
}

/** Hands focus to the next badge's remove button, or the one before it. */
function focusNeighbor(root: HTMLElement) {
  const group = root.closest("ul, ol, [role=list], [role=group]") ?? root.parentElement;
  const badges = [...(group?.querySelectorAll<HTMLElement>("[data-slot=badge]") ?? [])];
  const at = badges.indexOf(root);
  const open = (badge: HTMLElement) =>
    badge.hasAttribute("data-removed") ? null : badge.querySelector<HTMLElement>("[data-slot=badge-remove]");
  for (const badge of [...badges.slice(at + 1), ...badges.slice(0, at).reverse()]) {
    const button = open(badge);
    if (button) {
      button.focus();
      return;
    }
  }
}

export type BadgeProps = Omit<ComponentProps<"span">, "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"> & {
  /** Color meaning of the badge. Default: "neutral" */
  tone?: BadgeTone;
  /** How strongly the tone fills the badge. Default: "soft" */
  variant?: BadgeVariant;
  /** Height and type size: 20 px or 24 px. Default: "md" */
  size?: BadgeSize;
  /** Show a dot in the tone's color before the label. Default: false */
  dot?: boolean;
  /** Number shown after the label; its digits roll when it changes. */
  count?: number;
  /** Largest count written out; anything above reads as that number with a plus. Default: 99 */
  max?: number;
  /** Show a remove button and let an agent remove the badge. Default: false */
  removable?: boolean;
  /** Callback fired when a person or an agent removes the badge; `details.cancel()` keeps it. */
  onRemove?: (details: BadgeRemoveDetails) => void;
  /** Callback fired once the badge has left; drop it from your list here. */
  onRemoved?: () => void;
  /** Play a soft pop as the badge leaves. Default: false */
  sound?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof badgeMessages>;
};

/**
 * Small pill label with tones and variants, an optional dot, a count whose
 * digits roll, and an optional remove button that closes the gap as it leaves.
 * An agent can read its label and count, and remove it when it is removable.
 */
export function Badge({
  tone = "neutral",
  variant = "soft",
  size = "md",
  dot = false,
  count,
  max = 99,
  removable = false,
  onRemove,
  onRemoved,
  sound = false,
  labels,
  className,
  children,
  ...props
}: BadgeProps) {
  const t = useMessages("badge", badgeMessages, labels);
  const { reduced } = useMotionPresets();
  const playPop = useSound(popOutSound, { enabled: sound });
  const [leaving, setLeaving] = useState<{ space: number } | null>(null);
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const hydrated = useHydrated();

  if (gone) return null;

  // A badge on its way out stays the kind it was, so it can finish leaving.
  const Parts = removable || leaving ? RemovableBadge : FixedBadge;
  const shown = count === undefined ? "" : count > max ? `${max}+` : String(count);

  return (
    <Parts.Root
      {...props}
      count={count}
      tone={tone}
      removable={removable}
      onRemove={(_value, details) => {
        onRemove?.(details);
        const el = rootRef.current;
        if (details.canceled || !el) return;
        playPop();
        if (el.contains(document.activeElement)) focusNeighbor(el);
        setLeaving({ space: spaceLeftBy(el) });
      }}
      render={
        <motion.span
          ref={rootRef}
          initial={false}
          animate={
            !leaving
              ? { opacity: 1 }
              : reduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.8, width: 0, paddingInline: 0, marginInlineEnd: -leaving.space }
          }
          transition={{ duration: POPUP_EXIT_MS / 1000, ease: EASE_OUT }}
          onAnimationComplete={() => {
            if (!leaving) return;
            setGone(true);
            onRemoved?.();
          }}
        />
      }
      className={cn(
        "relative inline-flex shrink-0 select-none items-center whitespace-nowrap rounded-full border font-medium align-middle",
        "transition-[background-color,border-color,color] duration-200",
        "data-[removed]:pointer-events-none data-[removed]:overflow-hidden",
        SIZE_CLASSES[size],
        TEXT_CLASSES[tone],
        VARIANT_CLASSES[variant][tone],
        className,
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full bg-current", tone === "neutral" && "opacity-60")}
        />
      ) : null}
      <Parts.Label>{children}</Parts.Label>
      {count !== undefined ? (
        <span
          className={cn(
            "-mr-1 inline-flex items-center justify-center rounded-full bg-current/12 px-1.5",
            size === "sm" ? "h-3.5" : "h-4",
          )}
        >
          <span
            // Digits have one width, so the pill grows on a spring when one is added.
            className="inline-flex justify-end overflow-hidden transition-[width] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)] motion-reduce:transition-none"
            style={{ width: `${shown.length * DIGIT_EM}em` }}
          >
            {/* The counter draws reduced motion its own way, which the server cannot foresee. */}
            {hydrated ? (
              <RollingCounter
                value={Math.min(count, max + 1)}
                format={() => shown}
                className="text-[length:inherit] text-current"
              />
            ) : (
              shown
            )}
          </span>
        </span>
      ) : null}
      {removable ? (
        <Parts.Remove
          className={cn(
            // The circle is small; the pseudo-element makes the press area 24 px.
            "relative -mr-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full after:absolute after:-inset-1",
            "transition-[background-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
            "hover:bg-current/15 active:scale-(--press-scale) motion-reduce:active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-current",
          )}
        >
          <span className="sr-only">{t("remove")}</span>
          <X aria-hidden="true" className="size-3" strokeWidth={2.25} />
        </Parts.Remove>
      ) : null}
    </Parts.Root>
  );
}
