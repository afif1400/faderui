"use client";

import {
  createToggleController,
  createToggleGroupController,
  Toggle as UiToggle,
  ToggleGroup as UiToggleGroup,
  ToggleIcon as UiToggleIcon,
} from "@ui-sdk/react/toggle";
import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
} from "react";
import { CHIP, KEY } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createToggleController, createToggleGroupController };

export type ToggleVariant = "default" | "outline" | "ghost";
export type ToggleSize = "sm" | "md" | "lg";

type ToggleGroupStyleContextValue = {
  inGroup: boolean;
  variant?: ToggleVariant;
  size?: ToggleSize;
};

const ToggleGroupStyleContext = createContext<ToggleGroupStyleContextValue>({
  inGroup: false,
});

const VARIANT_CLASSES: Record<ToggleVariant, string> = {
  default:
    "border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground data-[pressed]:border-fader-accent data-[pressed]:bg-fader-accent data-[pressed]:text-fader-accent-foreground",
  outline:
    `text-muted-foreground hover:border-border-strong hover:bg-surface-2 hover:text-foreground data-[pressed]:border-fader-accent data-[pressed]:bg-fader-accent data-[pressed]:text-fader-accent-foreground ${CHIP}`,
  ghost:
    "border-transparent bg-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground data-[pressed]:bg-surface-3 data-[pressed]:text-foreground",
};

const SIZE_CLASSES: Record<ToggleSize, string> = {
  sm: "h-8 min-w-8 gap-1.5 rounded-full px-3.5 text-xs",
  md: "h-9 min-w-9 gap-1.5 rounded-full px-4 text-sm",
  lg: "h-11 min-w-11 gap-2 rounded-full px-5 text-sm",
};

const ICON_SIZE_CLASSES: Record<ToggleSize, string> = {
  sm: "size-8 rounded-full px-0",
  md: "size-9 rounded-full px-0",
  lg: "size-11 rounded-full px-0",
};

// A toggle whose only content is one `ToggleIcon` (or a bare `<svg>`) is icon-only, so it
// renders as a circle; anything else, including a render function, keeps the text padding.
function isIconOnly(children: unknown): boolean {
  if (children == null || typeof children === "function") return false;
  const nodes = Children.toArray(children as ReactNode);
  const only = nodes[0];
  return (
    nodes.length === 1 && isValidElement(only) && (only.type === ToggleIcon || only.type === "svg")
  );
}

export type ToggleProps = ComponentProps<typeof UiToggle> & {
  /** Visual surface style for unpressed and pressed states. Default: "default" */
  variant?: ToggleVariant;
  /** Control height and padding preset. Default: "md" */
  size?: ToggleSize;
  /** Play the tactile click sound when toggled outside a `ToggleGroup`. Default: false */
  sound?: boolean;
};

/**
 * Pressable two-state toggle button built on `@ui-sdk/react/toggle`.
 * Works standalone or inside a `ToggleGroup` for single or multi-select toolbar actions.
 */
export function Toggle({
  variant,
  size,
  sound = false,
  className,
  onPressedChange,
  ...props
}: ToggleProps) {
  const group = useContext(ToggleGroupStyleContext);
  const resolvedVariant = variant ?? group.variant ?? "default";
  const resolvedSize = size ?? group.size ?? "md";
  const playClick = useSound(clickSound, { enabled: sound && !group.inGroup });

  return (
    <UiToggle
      {...props}
      onPressedChange={(pressed, details) => {
        onPressedChange?.(pressed, details);
        if (details.canceled) return;
        if (sound && !group.inGroup) {
          playClick({ pitch: pressed ? 1.06 : 0.92 });
        }
      }}
      className={(state) =>
        cn(
          "group/toggle relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-medium whitespace-nowrap",
          "transition-[background-color,border-color,color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
          "active:scale-(--press-scale) motion-reduce:active:scale-100",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
          VARIANT_CLASSES[resolvedVariant],
          // On, it is filled like the main button and has the same light. A ghost only turns grey.
          state.pressed === true && resolvedVariant !== "ghost" && KEY,
          isIconOnly(props.children) ? ICON_SIZE_CLASSES[resolvedSize] : SIZE_CLASSES[resolvedSize],
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}

export type ToggleIconProps = ComponentProps<typeof UiToggleIcon>;

/** Decorative icon slot inside a `Toggle`, hidden from screen readers and optionally RTL-mirrored. */
export function ToggleIcon({ className, ...props }: ToggleIconProps) {
  return (
    <UiToggleIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex shrink-0 items-center justify-center [&>svg]:size-4 data-[mirror]:rtl:-scale-x-100",
      )}
    />
  );
}

export type ToggleGroupProps<T extends string = string> = ComponentProps<
  typeof UiToggleGroup<T>
> & {
  /** Shared visual variant inherited by child `Toggle` buttons. Default: "default" */
  variant?: ToggleVariant;
  /** Shared size preset inherited by child `Toggle` buttons. Default: "md" */
  size?: ToggleSize;
  /** Play the tactile click sound whenever the group's pressed values change. Default: false */
  sound?: boolean;
};

/**
 * Toolbar-style group of `Toggle` buttons sharing one value array and roving arrow-key focus.
 */
export function ToggleGroup<T extends string = string>({
  variant = "default",
  size = "md",
  sound = false,
  className,
  onValueChange,
  ...props
}: ToggleGroupProps<T>) {
  const playClick = useSound(clickSound, { enabled: sound });

  return (
    <ToggleGroupStyleContext.Provider value={{ inGroup: true, variant, size }}>
      <UiToggleGroup<T>
        {...(props as ComponentProps<typeof UiToggleGroup<T>>)}
        onValueChange={(value, details) => {
          (onValueChange as ((v: T[], d: typeof details) => void) | undefined)?.(value, details);
          if (details.canceled) return;
          if (sound) playClick();
        }}
        // The tray sits outside the control size scale: each Toggle inside keeps its own scale
        // height, as it must when the tray is removed in a Toolbar. The tray is a pill around
        // pill toggles. Upright, a full pill would round to half the tray's width and cut the
        // first and last toggles, so it takes rounded-3xl, close to the 21 to 27 px radius that
        // stays concentric with the toggles 5 px inside.
        className={withClasses(
          className,
          "inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface-2 p-1",
          "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-3xl",
          "data-[disabled]:opacity-50",
        )}
      />
    </ToggleGroupStyleContext.Provider>
  );
}
