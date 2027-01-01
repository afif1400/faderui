"use client";

import { motion } from "motion/react";
import { type ComponentProps, useRef } from "react";
import { flushSync } from "react-dom";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
  type SegmentedControlProps,
  type SegmentedControlSize,
} from "@/components/ui/segmented-control";
import { EASE_IN_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for ThemeToggle. */
export const themeToggleMessages = {
  label: "Theme",
  light: "Light",
  system: "System",
  dark: "Dark",
};

/** What a person picked. `"system"` follows the device. */
export type ThemeChoice = "light" | "system" | "dark";

/** Day to night, so the thumb passes through the half disc on its way to the moon. */
const CHOICES: readonly ThemeChoice[] = ["light", "system", "dark"];

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

// One disc goes through every phase. A second circle in the colour of the
// ground covers part of it: none of the sun, a corner of the moon, and, grown
// so large that its edge is straight, exactly half for the system. Painted and
// not masked, as a mask that moves is redrawn each frame.
const PHASES = {
  light: {
    disc: { scale: 1 },
    shade: { x: 17, y: -17, scale: 1 },
    rays: { scale: 1, rotate: 0, opacity: 1 },
    rim: { opacity: 0 },
  },
  system: {
    disc: { scale: 1.6 },
    shade: { x: 42, y: 0, scale: 6 },
    rays: { scale: 0.4, rotate: 45, opacity: 0 },
    rim: { opacity: 1 },
  },
  dark: {
    disc: { scale: 1.75 },
    shade: { x: 5, y: -4.5, scale: 1 },
    rays: { scale: 0.4, rotate: 90, opacity: 0 },
    rim: { opacity: 0 },
  },
} as const;

function Phase({ phase, className }: { phase: ThemeChoice; className?: string }) {
  const { reduced, layout } = useMotionPresets();
  const transition = reduced ? { duration: 0 } : layout;
  const { disc, shade, rays, rim } = PHASES[phase];

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" data-phase={phase} className={cn("overflow-hidden", className)}>
      <motion.circle cx="12" cy="12" r="4.6" fill="currentColor" initial={false} animate={disc} transition={transition} />
      <motion.circle
        cx="12"
        cy="12"
        r="7"
        fill="var(--phase-ground)"
        initial={false}
        animate={shade}
        transition={transition}
      />
      <motion.circle
        cx="12"
        cy="12"
        r="7.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        initial={false}
        animate={rim}
        transition={transition}
      />
      <motion.g initial={false} animate={rays} transition={transition}>
        {RAYS.map((turn) => (
          <path
            key={turn}
            d="M12 2.6v2.1"
            transform={`rotate(${turn} 12 12)`}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        ))}
      </motion.g>
    </svg>
  );
}

// The new theme opens as a circle over a picture of the old one. It crosses the
// whole window, so it takes longer than a control's own motion, and it moves a
// clip and not a transform, as the page inside the circle must stay in place.
// The rules hold only while `data-theme-reveal` is on the root element, so other
// view transitions in the app keep their own look. The browser sends no clicks to
// the page while its picture is up, which is a reason to keep this short.
const REVEAL_MS = 500;
const REVEAL_CENTER = "at var(--theme-reveal-x) var(--theme-reveal-y)";
const REVEAL_CSS =
  `@keyframes faderui-theme-reveal{from{clip-path:circle(0px ${REVEAL_CENTER})}to{clip-path:circle(var(--theme-reveal-radius) ${REVEAL_CENTER})}}` +
  ":root[data-theme-reveal]::view-transition-old(root){animation:none;mix-blend-mode:normal}" +
  `:root[data-theme-reveal]::view-transition-new(root){animation:faderui-theme-reveal ${REVEAL_MS}ms cubic-bezier(${EASE_IN_OUT.join(", ")}) both;mix-blend-mode:normal}`;

/** The CSS properties a theme change recolours. */
const COLORS = /color|shadow|fill|stroke/;

/** The reveal on the page now. A newer one ends it early and takes over the root element. */
let running: ViewTransition | null = null;

/** Runs `apply` so that the page it changes opens from `origin`, or at once where that cannot or should not move. */
function revealFrom(origin: Element | null, apply: () => void) {
  if (
    !origin ||
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    apply();
    return;
  }

  // An agent can change a toggle that is scrolled away; the circle then opens
  // from the edge of the window nearest to it.
  const box = origin.getBoundingClientRect();
  const x = Math.min(Math.max(box.left + box.width / 2, 0), window.innerWidth);
  const y = Math.min(Math.max(box.top + box.height / 2, 0), window.innerHeight);
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const root = document.documentElement;
  root.style.setProperty("--theme-reveal-x", `${x}px`);
  root.style.setProperty("--theme-reveal-y", `${y}px`);
  root.style.setProperty("--theme-reveal-radius", `${Math.ceil(radius)}px`);
  root.setAttribute("data-theme-reveal", "");

  const transition = document.startViewTransition(() => {
    // The new page shows as soon as this returns, so React state set inside
    // `apply` has to reach it first, and buttons and links that fade between
    // colours have to be in the new ones already. The thumb keeps its slide.
    flushSync(apply);
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition && COLORS.test(animation.transitionProperty)) animation.finish();
    }
  });
  running = transition;
  const clear = () => {
    if (running !== transition) return;
    running = null;
    root.removeAttribute("data-theme-reveal");
    for (const name of ["x", "y", "radius"]) root.style.removeProperty(`--theme-reveal-${name}`);
  };
  // `ready` rejects when the browser skips the picture, as in a hidden tab. The
  // theme is still applied, so there is nothing to report.
  transition.ready.catch(() => {});
  transition.finished.then(clear, clear);
}

// The tray is on the shared control scale (32 / 36 / 44 px); each choice is a
// circle that fills its height.
const ITEM_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "w-7 px-0",
  md: "w-8 px-0",
  lg: "w-10 px-0",
};

const GLYPH_CLASSES: Record<SegmentedControlSize, string> = {
  sm: "size-4",
  md: "size-4.5",
  lg: "size-5",
};

type ThemeChangeDetails = Parameters<NonNullable<SegmentedControlProps<ThemeChoice>["onValueChange"]>>[1];

export type ThemeToggleProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> & {
  /** Controlled choice. */
  value?: ThemeChoice;
  /** Initial uncontrolled choice. Default: "system" */
  defaultValue?: ThemeChoice;
  /** Callback fired with the new choice and its change details; store the theme here, and apply it here for a change without the reveal. */
  onValueChange?: (value: ThemeChoice, details: ThemeChangeDetails) => void;
  /** Puts a new choice on the page. When set, the new theme opens across the page as a circle from the chosen option; it changes at once under reduced motion or without View Transitions support. Runs after `onValueChange`, for people and agents alike, and not for a cancelled change. */
  applyTheme?: (value: ThemeChoice) => void;
  /** Tray height: 32, 36 or 44 px. Default: "md" */
  size?: SegmentedControlSize;
  /** Stops people and agents from changing the choice. Default: false */
  disabled?: boolean;
  /** Play the mechanical detent tick when the choice changes. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof themeToggleMessages>;
};

/**
 * Light, system and dark switch whose thumb carries one disc through its
 * phases: sun, half disc, moon. It reports the choice and leaves the document
 * and storage to the app; give it the app's `applyTheme` and it reveals the new
 * theme across the page.
 */
export function ThemeToggle({
  value,
  defaultValue = "system",
  onValueChange,
  applyTheme,
  size = "md",
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ThemeToggleProps) {
  const t = useMessages("theme-toggle", themeToggleMessages, labels);
  const options = useRef<Partial<Record<ThemeChoice, HTMLElement | null>>>({});

  return (
    <SegmentedControl<ThemeChoice>
      {...props}
      aria-label={props["aria-labelledby"] ? undefined : (ariaLabel ?? t("label"))}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={(next, details) => {
        if (!next) return;
        onValueChange?.(next, details);
        if (applyTheme && !details.canceled) revealFrom(options.current[next] ?? null, () => applyTheme(next));
      }}
      size={size}
      disabled={disabled}
      sound={sound}
      showIndicator={false}
      className={cn("gap-0 [--phase-ground:var(--surface-2)]", className)}
    >
      {(state) => (
        <>
          {applyTheme ? (
            <style href="faderui-theme-toggle" precedence="medium">
              {REVEAL_CSS}
            </style>
          ) : null}
          {CHOICES.map((choice) => (
            <SegmentedControlItem
              key={choice}
              ref={(node) => {
                options.current[choice] = node;
              }}
              value={choice}
              aria-label={t(choice)}
              className={ITEM_CLASSES[size]}
            >
              <Phase phase={choice} className={GLYPH_CLASSES[size]} />
            </SegmentedControlItem>
          ))}
          {/* Over the choices, so the glyph that moves hides the one it lands on.
              Until it is measured it is not shown and every choice still reads.
              In dark the ground includes the light that lies over the indicator. */}
          <SegmentedControlIndicator className="z-20 inline-flex items-center justify-center text-foreground [--phase-ground:var(--mat-face)] dark:[--phase-ground:color-mix(in_srgb,var(--mat-face)_95%,white)]">
            <Phase phase={(state.value ?? "system") as ThemeChoice} className={GLYPH_CLASSES[size]} />
          </SegmentedControlIndicator>
        </>
      )}
    </SegmentedControl>
  );
}
