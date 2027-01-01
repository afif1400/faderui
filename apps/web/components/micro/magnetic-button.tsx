"use client";

import { Button as UiButton } from "@ui-sdk/react/button";
import { Loader2 } from "lucide-react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { type ComponentProps, useCallback, useEffect, useRef } from "react";
import { SPRING_MOUSE } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY, LIT } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { withClasses } from "@/lib/with-classes";

/** Default English labels for MagneticButton. */
export const magneticButtonMessages = {
  pending: "Loading",
};

export type MagneticButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type MagneticButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<MagneticButtonVariant, string> = {
  primary:
    `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`,
  secondary:
    `border-border bg-secondary text-secondary-foreground hover:border-border-strong hover:bg-surface-3 ${LIT}`,
  outline:
    `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`,
  ghost:
    "border-transparent bg-transparent text-foreground hover:bg-surface-2",
};

const SIZE_CLASSES: Record<MagneticButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-full px-3.5 text-xs",
  // On touch screens md keeps the 40 px hit area it had before it moved to the
  // 36 px scale.
  md: "h-9 gap-2 rounded-full px-4 text-sm any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-x-0 any-pointer-coarse:before:-inset-y-0.75",
  lg: "h-11 gap-2 rounded-full px-5 text-sm",
};

export type MagneticButtonProps = ComponentProps<typeof UiButton> & {
  /** Maximum pointer-attraction travel in pixels along each axis. Default: 10 */
  strength?: number;
  /** Visual emphasis of the button. Default: "primary" */
  variant?: MagneticButtonVariant;
  /** Control height and padding preset. Default: "md" */
  size?: MagneticButtonSize;
  /** Play the tactile click sound on activation. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof magneticButtonMessages>;
};

/**
 * Tactile cursor-attracted button built on `@ui-sdk/react/button`, guarded by
 * hover-capability detection and reduced-motion preferences.
 */
export function MagneticButton({
  strength = 10,
  variant = "primary",
  size = "md",
  sound = false,
  disabled = false,
  pendingAnnouncement,
  labels,
  onClick,
  className,
  children,
  ...props
}: MagneticButtonProps) {
  const t = useMessages("magnetic-button", magneticButtonMessages, labels);
  const hoverCapable = useHoverCapable();
  const { reduced } = useMotionPresets();
  const playClick = useSound(clickSound, { enabled: sound });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, SPRING_MOUSE);
  const y = useSpring(rawY, SPRING_MOUSE);
  const active = hoverCapable && !reduced && !disabled;

  const resetPosition = useCallback(() => {
    rawX.set(0);
    rawY.set(0);
  }, [rawX, rawY]);

  useEffect(() => {
    const node = containerRef.current;
    if (!active || !node) {
      resetPosition();
      return;
    }

    const handlePointerMove = (event: globalThis.PointerEvent) => {
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const offsetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const offsetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      rawX.set(Math.max(-1, Math.min(1, offsetX)) * strength);
      rawY.set(Math.max(-1, Math.min(1, offsetY)) * strength);
    };

    node.addEventListener("pointermove", handlePointerMove);
    node.addEventListener("pointerleave", resetPosition);
    return () => {
      node.removeEventListener("pointermove", handlePointerMove);
      node.removeEventListener("pointerleave", resetPosition);
    };
  }, [active, rawX, rawY, resetPosition, strength]);

  return (
    <div ref={containerRef} className="relative inline-flex">
      <motion.span style={active ? { x, y } : undefined} className="inline-flex will-change-transform">
        <UiButton
          {...props}
          disabled={disabled}
          pendingAnnouncement={pendingAnnouncement ?? t("pending")}
          onBlur={(event) => {
            resetPosition();
            props.onBlur?.(event);
          }}
          onClick={(event, details) => {
            if (sound) playClick();
            return onClick?.(event, details);
          }}
          className={withClasses(
            className,
            "group/magnetic relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-medium whitespace-nowrap",
            "transition-[background-color,border-color,color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
            "active:scale-(--press-scale) motion-reduce:active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            "disabled:pointer-events-none disabled:opacity-45 data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
            "data-[pending]:cursor-wait data-[pending]:opacity-85",
            VARIANT_CLASSES[variant],
            SIZE_CLASSES[size],
          )}
        >
          {(state) => (
            <>
              <Loader2
                aria-hidden="true"
                className="hidden size-4 shrink-0 animate-spin motion-reduce:animate-none group-data-[pending]/magnetic:inline-block"
              />
              {typeof children === "function" ? children(state) : children}
            </>
          )}
        </UiButton>
      </motion.span>
    </div>
  );
}
