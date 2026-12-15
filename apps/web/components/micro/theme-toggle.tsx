"use client";

import { motion } from "motion/react";
import type { ComponentProps } from "react";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
  type SegmentedControlProps,
  type SegmentedControlSize,
} from "@/components/ui/segmented-control";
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
  /** Callback fired with the new choice and its change details; apply and store the theme here. */
  onValueChange?: (value: ThemeChoice, details: ThemeChangeDetails) => void;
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
 * and storage to the app.
 */
export function ThemeToggle({
  value,
  defaultValue = "system",
  onValueChange,
  size = "md",
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ThemeToggleProps) {
  const t = useMessages("theme-toggle", themeToggleMessages, labels);

  return (
    <SegmentedControl<ThemeChoice>
      {...props}
      aria-label={props["aria-labelledby"] ? undefined : (ariaLabel ?? t("label"))}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={(next, details) => {
        if (next) onValueChange?.(next, details);
      }}
      size={size}
      disabled={disabled}
      sound={sound}
      showIndicator={false}
      className={cn("gap-0 [--phase-ground:var(--surface-2)]", className)}
    >
      {(state) => (
        <>
          {CHOICES.map((choice) => (
            <SegmentedControlItem key={choice} value={choice} aria-label={t(choice)} className={ITEM_CLASSES[size]}>
              <Phase phase={choice} className={GLYPH_CLASSES[size]} />
            </SegmentedControlItem>
          ))}
          {/* Over the choices, so the glyph that moves hides the one it lands on.
              Until it is measured it is not shown and every choice still reads. */}
          <SegmentedControlIndicator className="z-20 inline-flex items-center justify-center text-foreground [--phase-ground:var(--card)]">
            <Phase phase={(state.value ?? "system") as ThemeChoice} className={GLYPH_CLASSES[size]} />
          </SegmentedControlIndicator>
        </>
      )}
    </SegmentedControl>
  );
}
