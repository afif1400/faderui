"use client";

import {
  createSwitchController,
  Switch as UiSwitch,
  SwitchThumb as UiSwitchThumb,
} from "@ui-sdk/react/switch";
import type { ComponentProps } from "react";
import { useSound } from "@/lib/sound";
import { snapSound } from "@/lib/sounds/snap";
import { withClasses } from "@/lib/with-classes";

export { createSwitchController };

export type SwitchSize = "sm" | "md";

export interface SwitchProps extends ComponentProps<typeof UiSwitch> {
  /** Whether the switch is on. Pass it to control the switch. */
  checked?: boolean;
  /** Control dimensions. Default: "md" */
  size?: SwitchSize;
  /** Play the tactile magnetic snap sound when toggled. Default: false */
  sound?: boolean;
}

/**
 * Animated binary switch built on `@ui-sdk/react/switch`.
 * Glides on Fader UI's press spring with subtle directional stretch and reduced-motion fallback.
 */
export function Switch({
  size = "md",
  sound = false,
  className,
  onCheckedChange,
  children,
  ...props
}: SwitchProps) {
  const playSnap = useSound(snapSound, { enabled: sound });

  return (
    <UiSwitch
      {...props}
      onCheckedChange={(checked, details) => {
        onCheckedChange?.(checked, details);
        if (details.canceled) return;
        if (sound) playSnap({ pitch: checked ? 1.06 : 0.86 });
      }}
      className={withClasses(
        className,
        "group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-border-strong/80 bg-surface-3 p-0.5 shadow-inner",
        "transition-[background-color,border-color] duration-200 ease-[var(--ease-fader-out)]",
        "data-[checked]:border-fader-accent data-[checked]:bg-fader-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
        // A finger gets a bigger target than the track it sees.
        "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2",
        size === "sm" ? "h-5 w-9" : "h-6 w-11",
      )}
    >
      {children ?? <SwitchThumb size={size} />}
    </UiSwitch>
  );
}

export interface SwitchThumbProps extends ComponentProps<typeof UiSwitchThumb> {
  /** Thumb dimensions matching the parent `Switch`. Default: "md" */
  size?: SwitchSize;
}

/** Sliding thumb rendered inside `Switch`. */
export function SwitchThumb({ size = "md", className, ...props }: SwitchThumbProps) {
  return (
    <UiSwitchThumb
      {...props}
      className={withClasses(
        className,
        "pointer-events-none block rounded-full bg-foreground/70 shadow-sm ring-1 ring-black/5 data-[checked]:bg-fader-accent-foreground",
        "transition-[translate,scale,background-color] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "group-active/switch:scale-x-[calc(1+var(--switch-stretch))] motion-reduce:group-active/switch:scale-x-100",
        "motion-reduce:transition-none",
        size === "sm"
          ? "size-3.5 data-[checked]:translate-x-4"
          : "size-4.5 data-[checked]:translate-x-5",
      )}
    />
  );
}
