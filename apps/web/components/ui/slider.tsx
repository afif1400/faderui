"use client";

import { useFieldControl } from "@ui-sdk/react/field";
import {
  createSliderController,
  type NumberFormat,
  Slider as UiSlider,
  SliderControl as UiSliderControl,
  SliderIndicator as UiSliderIndicator,
  SliderThumb as UiSliderThumb,
  SliderTrack as UiSliderTrack,
  SliderValue as UiSliderValue,
} from "@ui-sdk/react/slider";
import { type ComponentProps, createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createSliderController };
export type { NumberFormat };

/** Default English accessible labels for auto-rendered `Slider` range thumbs. */
export const sliderMessages = {
  thumb: "Value",
  rangeThumb: "Handle {index}",
};

export type SliderSize = "sm" | "md";
export type SliderVariant = "accent" | "fade" | "primary";

type SliderStyleContextValue = {
  size: SliderSize;
  variant: SliderVariant;
};

const SliderStyleContext = createContext<SliderStyleContextValue>({
  size: "md",
  variant: "accent",
});

const INDICATOR_VARIANT_CLASSES: Record<SliderVariant, string> = {
  accent: "bg-fader-accent",
  fade: "bg-linear-to-r from-fader-accent to-fader-accent/55",
  primary: "bg-primary",
};

const THUMB_BORDER_CLASSES: Record<SliderVariant, string> = {
  accent: "border-fader-accent",
  fade: "border-fader-accent",
  primary: "border-primary",
};

export type SliderProps<Value extends number | number[] = number | number[]> = ComponentProps<
  typeof UiSlider<Value>
> & {
  /** Track thickness and thumb diameter preset. Default: "md" */
  size?: SliderSize;
  /** Fill color style for the active range indicator. Default: "accent" */
  variant?: SliderVariant;
  /** Play subtle pitch-mapped tick audio as values change. Default: false */
  sound?: boolean;
  /** Localized accessible names for auto-rendered thumbs: `thumb` for a single one, `rangeThumb` for each one of a range. A `Field` label names a single thumb in place of `thumb`. */
  labels?: Partial<typeof sliderMessages>;
};

/**
 * Single-value or multi-thumb range slider built on `@ui-sdk/react/slider`.
 * Supports horizontal and vertical axes, keyboard stepping, formatting, and tactile audio detents.
 */
export function Slider<Value extends number | number[] = number | number[]>({
  size = "md",
  variant = "accent",
  sound = false,
  labels,
  min = 0,
  max = 100,
  className,
  onValueChange,
  children,
  ...props
}: SliderProps<Value>) {
  const t = useMessages("slider", sliderMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.75 });
  const lastSoundAt = useRef(0);

  const initialSource = props.value ?? props.defaultValue;
  const thumbIndices = Array.isArray(initialSource)
    ? initialSource.map((_, idx) => idx)
    : [0];

  return (
    <SliderStyleContext.Provider value={{ size, variant }}>
      <UiSlider<Value>
        {...(props as ComponentProps<typeof UiSlider<Value>>)}
        min={min}
        max={max}
        onValueChange={(next, details) => {
          (onValueChange as ((v: Value, d: typeof details) => void) | undefined)?.(next, details);
          if (details.canceled) return;
          if (sound) {
            const now = typeof performance !== "undefined" ? performance.now() : Date.now();
            if (now - lastSoundAt.current >= 32) {
              lastSoundAt.current = now;
              const thumbIndex = details.thumb ?? 0;
              const activeValue: number = Array.isArray(next)
                ? (next[thumbIndex] ?? next[0] ?? min)
                : Number(next);
              const span = max - min;
              const ratio = span > 0 ? Math.min(1, Math.max(0, (activeValue - min) / span)) : 0.5;
              playTick({ pitch: 0.85 + ratio * 0.35 });
            }
          }
        }}
        className={withClasses(
          className,
          "group/slider flex w-full flex-col gap-2",
          "data-[orientation=vertical]:h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-row data-[orientation=vertical]:items-center",
          "data-[disabled]:opacity-50",
        )}
      >
        {children ?? (
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              {thumbIndices.length > 1 ? (
                thumbIndices.map((thumbIndex) => (
                  <SliderThumb
                    key={`thumb-${thumbIndex}`}
                    index={thumbIndex}
                    aria-label={t("rangeThumb", { index: thumbIndex + 1 })}
                  />
                ))
              ) : (
                <DefaultThumb label={t("thumb")} />
              )}
            </SliderTrack>
          </SliderControl>
        )}
      </UiSlider>
    </SliderStyleContext.Provider>
  );
}

/**
 * The single thumb `Slider` renders for you, named by `label` unless the page
 * already labels its input. An `aria-label` would beat a `Field` label or a
 * wrapping `<label>`, so it goes on only when the input has neither.
 */
function DefaultThumb({ label }: { label: string }) {
  // Renders this thumb again when the label of a surrounding Field comes or goes.
  useFieldControl();
  const thumbRef = useRef<HTMLDivElement>(null);
  const [labelled, setLabelled] = useState(false);

  useLayoutEffect(() => {
    setLabelled(Boolean(thumbRef.current?.querySelector("input")?.labels?.length));
  });

  return <SliderThumb ref={thumbRef} aria-label={labelled ? undefined : label} />;
}

export type SliderControlProps = ComponentProps<typeof UiSliderControl>;

/** Interactive hit target surrounding `SliderTrack` for pointer presses and drags. */
export function SliderControl({ className, ...props }: SliderControlProps) {
  return (
    <UiSliderControl
      {...props}
      className={withClasses(
        className,
        "relative flex w-full cursor-pointer touch-none select-none items-center py-2.5",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:px-2.5 data-[orientation=vertical]:py-0",
        "data-[disabled]:cursor-not-allowed",
      )}
    />
  );
}

export type SliderTrackProps = ComponentProps<typeof UiSliderTrack>;

/** Rail holding the `SliderIndicator` fill and draggable `SliderThumb` handles. */
export function SliderTrack({ className, ...props }: SliderTrackProps) {
  const { size } = useContext(SliderStyleContext);

  return (
    <UiSliderTrack
      {...props}
      className={withClasses(
        className,
        "relative w-full grow overflow-visible rounded-full bg-surface-3 shadow-inner",
        size === "sm"
          ? "h-1 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1"
          : "h-1.5 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5",
      )}
    />
  );
}

export type SliderIndicatorProps = ComponentProps<typeof UiSliderIndicator>;

/** Filled active range inside `SliderTrack`. */
export function SliderIndicator({ className, ...props }: SliderIndicatorProps) {
  const { variant } = useContext(SliderStyleContext);

  return (
    <UiSliderIndicator
      {...props}
      className={withClasses(
        className,
        "pointer-events-none rounded-full",
        INDICATOR_VARIANT_CLASSES[variant],
      )}
    />
  );
}

export type SliderThumbProps = ComponentProps<typeof UiSliderThumb>;

/** Draggable thumb handle containing the focusable native range input. */
export function SliderThumb({ className, ...props }: SliderThumbProps) {
  const { size, variant } = useContext(SliderStyleContext);

  return (
    <UiSliderThumb
      {...props}
      className={withClasses(
        className,
        "block cursor-grab rounded-full border-2 bg-background shadow-sm",
        "transition-[box-shadow,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:scale-108 data-[dragging]:cursor-grabbing data-[dragging]:scale-112 data-[dragging]:shadow-md",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:hover:scale-100",
        "motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:data-[dragging]:scale-100",
        THUMB_BORDER_CLASSES[variant],
        size === "sm" ? "size-3.5" : "size-4",
      )}
    />
  );
}

export type SliderValueProps = ComponentProps<typeof UiSliderValue>;

/** Formatted numeric readout for the current `Slider` value or range. */
export function SliderValue({ className, ...props }: SliderValueProps) {
  return (
    <UiSliderValue
      {...props}
      className={withClasses(className, "text-xs font-medium tabular-nums text-muted-foreground")}
    />
  );
}
