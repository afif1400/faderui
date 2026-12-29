"use client";

import {
  ColorPicker as UiColorPicker,
  ColorPickerArea as UiColorPickerArea,
  ColorPickerAreaCanvas as UiColorPickerAreaCanvas,
  ColorPickerAreaThumb as UiColorPickerAreaThumb,
  ColorPickerChannelInput as UiColorPickerChannelInput,
  ColorPickerEyeDropper as UiColorPickerEyeDropper,
  ColorPickerInput as UiColorPickerInput,
  ColorPickerSlider as UiColorPickerSlider,
  ColorPickerSliderThumb as UiColorPickerSliderThumb,
  ColorPickerSwatch as UiColorPickerSwatch,
  ColorPickerSwatches as UiColorPickerSwatches,
  ColorPickerSwatchItem as UiColorPickerSwatchItem,
} from "@ui-sdk/react/color-picker";
import { Pipette } from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  createPopoverController,
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "@/components/ui/popover";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createPopoverController };

/** Stable color editing spaces supported by `ColorPicker`. */
export type ColorPickerSpace = "hsv" | "hsl" | "srgb" | "oklch";

/** Stable CSS output formats supported by `ColorPicker`. */
export type ColorPickerFormat =
  | "hex"
  | "srgb"
  | "hsl"
  | "hwb"
  | "lab"
  | "lch"
  | "oklab"
  | "oklch"
  | "display-p3";

/** Stable color channels editable via sliders, areas, and numeric inputs. */
export type ColorPickerChannel =
  | "hue"
  | "saturation"
  | "brightness"
  | "lightness"
  | "chroma"
  | "red"
  | "green"
  | "blue"
  | "alpha";

/** Stable gamut clamping modes for `ColorPicker`. */
export type ColorPickerGamut = "srgb" | "p3";

/** Default English accessible labels for `ColorPicker` controls and inputs. */
export const colorPickerMessages = {
  trigger: "Choose color",
  colorInput: "Color value",
  swatches: "Color presets",
  eyeDropper: "Pick color from screen",
  hue: "Hue",
  saturation: "Saturation",
  brightness: "Brightness",
  lightness: "Lightness",
  chroma: "Chroma",
  red: "Red",
  green: "Green",
  blue: "Blue",
  alpha: "Alpha",
  areaThumb: "{x} and {y}",
};

/** Each space's channels: the area's across, the area's up, and the one a slider or input edits by default. */
const SPACE_CHANNELS: Record<ColorPickerSpace, [ColorPickerChannel, ColorPickerChannel, ColorPickerChannel]> = {
  hsv: ["saturation", "brightness", "hue"],
  hsl: ["saturation", "lightness", "hue"],
  srgb: ["red", "green", "blue"],
  oklch: ["chroma", "lightness", "hue"],
};

/** The channel a part edits: UI SDK uses the slider's default for one the space does not have. */
function channelIn(space: ColorPickerSpace, channel: ColorPickerChannel): ColorPickerChannel {
  const channels = SPACE_CHANNELS[space];
  return channel === "alpha" || channels.includes(channel) ? channel : channels[2];
}

const CHECKERBOARD_BG =
  "repeating-conic-gradient(var(--surface-3) 0% 25%, var(--card) 0% 50%)";

/** A part's own styles, then the app's `style`, which may be a function of the part's state. */
function withStyle<State>(
  style: CSSProperties | ((state: State) => CSSProperties | undefined) | undefined,
  own: CSSProperties,
): CSSProperties | ((state: State) => CSSProperties) {
  return typeof style === "function"
    ? (state: State) => ({ ...own, ...style(state) })
    : { ...own, ...style };
}

type ColorPickerContextValue = {
  labels?: Partial<typeof colorPickerMessages>;
  color?: string;
  space: ColorPickerSpace;
};

const ColorPickerContext = createContext<ColorPickerContextValue>({ space: "hsv" });

/** The channels of the area or slider around a thumb, so the thumb can name them. */
const ColorPickerAxesContext = createContext<{
  x?: ColorPickerChannel;
  y?: ColorPickerChannel;
  channel?: ColorPickerChannel;
}>({});

/** Whether the picker is disabled, by itself, its field, or a fieldset. */
const ColorPickerDisabledContext = createContext(false);

export type ColorPickerProps = Omit<
  ComponentProps<typeof UiColorPicker>,
  "controller" | "debug" | "space" | "format" | "gamut"
> & {
  /** Editing color space determining area and slider channels. Default: "hsv" */
  space?: ColorPickerSpace;
  /** Output CSS color format emitted in values and forms. Default: "hex" for hsv, otherwise space */
  format?: ColorPickerFormat;
  /** Gamut boundary for clamping colors, or `false` to disable clamping. Default: "srgb" */
  gamut?: ColorPickerGamut | false;
  /** Play a quiet tick when picking or dragging colors. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for the thumbs, inputs, swatches, trigger, and eye dropper. The thumbs' spoken values stay in English unless you pass `aria-valuetext` to them. */
  labels?: Partial<typeof colorPickerMessages>;
};

/**
 * Color picker isolating UI SDK's experimental color-picker primitive behind stable Fader UI props.
 * Composes 2D color areas, hue/alpha sliders, presets, CSS/channel inputs, and optional popover triggers.
 */
export function ColorPicker({
  value: controlledValue,
  defaultValue,
  space = "hsv",
  format,
  gamut = "srgb",
  sound = false,
  labels,
  onValueChange,
  onValueCommit,
  className,
  children,
  ...props
}: ColorPickerProps) {
  const [uncontrolledColor, setUncontrolledColor] = useState<string | undefined>(defaultValue);
  const activeColor = controlledValue ?? uncontrolledColor;
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.7 });
  const lastSoundAt = useRef(0);

  const handleValueChange = useCallback<NonNullable<ColorPickerProps["onValueChange"]>>(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (controlledValue === undefined) setUncontrolledColor(next);
      if (!sound) return;
      if (details.reason === "drag") {
        const now = typeof performance !== "undefined" ? performance.now() : Date.now();
        if (now - lastSoundAt.current < 40) return;
        lastSoundAt.current = now;
        playTick({ pitch: 0.95 });
        return;
      }
      if (
        details.reason === "item-press" ||
        details.reason === "track-press" ||
        details.reason === "step-key" ||
        details.reason === "input-commit" ||
        details.reason === "eye-dropper-pick"
      ) {
        playTick();
      }
    },
    [controlledValue, onValueChange, playTick, sound],
  );

  const contextValue = useMemo<ColorPickerContextValue>(
    () => ({ labels, color: activeColor, space }),
    [labels, activeColor, space],
  );

  return (
    <ColorPickerContext.Provider value={contextValue}>
      <UiColorPicker
        {...props}
        space={space}
        format={format}
        gamut={gamut}
        value={controlledValue}
        defaultValue={controlledValue === undefined ? defaultValue : undefined}
        onValueChange={handleValueChange}
        onValueCommit={onValueCommit}
        className={withClasses(
          className,
          "flex flex-col gap-3",
          "data-[disabled]:opacity-55",
        )}
      >
        {(state) => (
          <ColorPickerDisabledContext.Provider value={state.disabled}>
            {typeof children === "function" ? children(state) : children}
          </ColorPickerDisabledContext.Provider>
        )}
      </UiColorPicker>
    </ColorPickerContext.Provider>
  );
}

export type ColorPickerAreaProps = Omit<ComponentProps<typeof UiColorPickerArea>, "x" | "y"> & {
  /** Horizontal channel mapped left to right. Default: space-dependent (e.g. "saturation") */
  x?: ColorPickerChannel;
  /** Vertical channel mapped bottom to top. Default: space-dependent (e.g. "brightness") */
  y?: ColorPickerChannel;
};

/** Interactive 2D color surface for dragging two channels simultaneously. */
export function ColorPickerArea({ x, y, className, style, ...props }: ColorPickerAreaProps) {
  const axes = useMemo(() => ({ x, y }), [x, y]);

  return (
    <ColorPickerAxesContext.Provider value={axes}>
      <UiColorPickerArea
        {...props}
        x={x}
        y={y}
        // From the edge of the border on. Drawn inside it, the gradient starts over under the see-through border.
        style={withStyle(style, {
          backgroundImage: "var(--color-area-background)",
          backgroundOrigin: "border-box",
        })}
        className={withClasses(
          className,
          "relative h-40 w-full cursor-crosshair touch-none select-none rounded-xl border border-border bg-surface-2 shadow-inner",
          "data-[disabled]:cursor-not-allowed",
        )}
      />
    </ColorPickerAxesContext.Provider>
  );
}

export type ColorPickerAreaCanvasProps = Omit<
  ComponentProps<typeof UiColorPickerAreaCanvas>,
  "x" | "y"
> & {
  /** Horizontal channel painted by the canvas. Default: inherits from `ColorPickerArea` */
  x?: ColorPickerChannel;
  /** Vertical channel painted by the canvas. Default: inherits from `ColorPickerArea` */
  y?: ColorPickerChannel;
};

/** Pixel-accurate canvas backdrop for non-gradient color spaces such as OKLCH. */
export function ColorPickerAreaCanvas({ className, ...props }: ColorPickerAreaCanvasProps) {
  return (
    <UiColorPickerAreaCanvas
      {...props}
      className={withClasses(className, "pointer-events-none rounded-[inherit]")}
    />
  );
}

export type ColorPickerAreaThumbProps = Omit<
  ComponentProps<typeof UiColorPickerAreaThumb>,
  "x" | "y"
> & {
  /** Horizontal channel controlled by this thumb. Default: inherits from `ColorPickerArea` */
  x?: ColorPickerChannel;
  /** Vertical channel controlled by this thumb. Default: inherits from `ColorPickerArea` */
  y?: ColorPickerChannel;
};

/** Draggable thumb indicator positioned over `ColorPickerArea`. */
export function ColorPickerAreaThumb({
  x: xProp,
  y: yProp,
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerAreaThumbProps) {
  const { labels, space } = useContext(ColorPickerContext);
  const axes = useContext(ColorPickerAxesContext);
  const t = useMessages("color-picker", colorPickerMessages, labels);
  const x = channelIn(space, xProp ?? axes.x ?? SPACE_CHANNELS[space][0]);
  const y = channelIn(space, yProp ?? axes.y ?? SPACE_CHANNELS[space][1]);
  // English writes the second name in lower case. Other languages keep their own, as German does.
  const yName = t(y) === colorPickerMessages[y] ? t(y).toLowerCase() : t(y);

  return (
    <UiColorPickerAreaThumb
      {...props}
      x={xProp}
      y={yProp}
      aria-label={ariaLabel ?? t("areaThumb", { x: t(x), y: yName })}
      style={withStyle(style, {
        backgroundColor: "var(--color-picker-color)",
      })}
      className={withClasses(
        className,
        "block size-4.5 cursor-grab rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.25)] outline-none",
        "[translate:-50%_-50%]",
        "transition-[scale,box-shadow] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:scale-110 active:cursor-grabbing active:scale-115 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[out-of-gamut]:border-dashed data-[disabled]:cursor-not-allowed",
      )}
    />
  );
}

export type ColorPickerSliderProps = Omit<
  ComponentProps<typeof UiColorPickerSlider>,
  "channel"
> & {
  /** Channel edited along this slider track. Default: "hue" (or "blue" in sRGB) */
  channel?: ColorPickerChannel;
};

/** Single-channel track slider (e.g. hue or alpha) painted with `--color-slider-background`. */
export function ColorPickerSlider({
  channel = "hue",
  orientation = "horizontal",
  className,
  style,
  ...props
}: ColorPickerSliderProps) {
  const axes = useMemo(() => ({ channel }), [channel]);

  return (
    <ColorPickerAxesContext.Provider value={axes}>
      <UiColorPickerSlider
        {...props}
        channel={channel}
        orientation={orientation}
        style={withStyle(style, {
          backgroundImage: `var(--color-slider-background), ${CHECKERBOARD_BG}`,
          backgroundSize: "100% 100%, 8px 8px",
          backgroundOrigin: "border-box",
        })}
        className={withClasses(
          className,
          "relative cursor-pointer touch-none select-none rounded-full border border-border shadow-inner",
          "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2",
          "data-[orientation=horizontal]:h-3.5 data-[orientation=horizontal]:w-full",
          "data-[orientation=vertical]:h-40 data-[orientation=vertical]:w-3.5",
          "data-[disabled]:cursor-not-allowed",
        )}
      />
    </ColorPickerAxesContext.Provider>
  );
}

export type ColorPickerSliderThumbProps = Omit<
  ComponentProps<typeof UiColorPickerSliderThumb>,
  "channel"
> & {
  /** Channel edited by this slider thumb. Default: inherits from `ColorPickerSlider` */
  channel?: ColorPickerChannel;
};

/** Draggable handle positioned along `ColorPickerSlider`. */
export function ColorPickerSliderThumb({
  channel: channelProp,
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerSliderThumbProps) {
  const { labels, space } = useContext(ColorPickerContext);
  const axes = useContext(ColorPickerAxesContext);
  const t = useMessages("color-picker", colorPickerMessages, labels);
  const channel = channelIn(space, channelProp ?? axes.channel ?? SPACE_CHANNELS[space][2]);

  return (
    <UiColorPickerSliderThumb
      {...props}
      channel={channelProp}
      aria-label={ariaLabel ?? t(channel)}
      style={withStyle(style, {
        backgroundColor: "var(--color-picker-color)",
      })}
      className={withClasses(
        className,
        "block size-4.5 cursor-grab rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.25)] outline-none",
        "data-[orientation=horizontal]:top-1/2 data-[orientation=horizontal]:[translate:-50%_-50%]",
        "data-[orientation=vertical]:left-1/2 data-[orientation=vertical]:[translate:-50%_50%]",
        "transition-[scale,box-shadow] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:scale-110 active:cursor-grabbing active:scale-115 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed",
      )}
    />
  );
}

export type ColorPickerSwatchProps = ComponentProps<typeof UiColorPickerSwatch>;

/** Preview swatch displaying the current color over a subtle alpha checkerboard. */
export function ColorPickerSwatch({ className, style, ...props }: ColorPickerSwatchProps) {
  return (
    <UiColorPickerSwatch
      {...props}
      style={withStyle(style, {
        backgroundImage: `linear-gradient(var(--color-picker-color), var(--color-picker-color)), ${CHECKERBOARD_BG}`,
        backgroundSize: "100% 100%, 8px 8px",
      })}
      className={withClasses(
        className,
        "size-7 shrink-0 rounded-md border border-border shadow-xs",
      )}
    />
  );
}

export type ColorPickerInputProps = ComponentProps<typeof UiColorPickerInput> & {
  /** Localized accessible label overrides for the CSS color text input. */
  labels?: Partial<typeof colorPickerMessages>;
};

/** Text input accepting any valid CSS color string on Enter or blur. */
export function ColorPickerInput({
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerInputProps) {
  const { labels: inheritedLabels } = useContext(ColorPickerContext);
  const t = useMessages("color-picker", colorPickerMessages, labels ?? inheritedLabels);

  return (
    <UiColorPickerInput
      {...props}
      aria-label={ariaLabel ?? t("colorInput")}
      className={withClasses(
        className,
        "h-8 w-full min-w-0 rounded-full border border-border bg-card px-3.5 font-mono text-xs pointer-coarse:text-base text-foreground tabular-nums shadow-xs outline-none",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
      )}
    />
  );
}

export type ColorPickerChannelInputProps = Omit<
  ComponentProps<typeof UiColorPickerChannelInput>,
  "channel"
> & {
  /** Color channel edited as a numeric value. Default: "hue" (or "blue" in sRGB) */
  channel?: ColorPickerChannel;
  /** Localized accessible label overrides for the channel input. */
  labels?: Partial<typeof colorPickerMessages>;
};

/** Numeric input editing a single color channel in human-readable units. */
export function ColorPickerChannelInput({
  channel: channelProp,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerChannelInputProps) {
  const { labels: inheritedLabels, space } = useContext(ColorPickerContext);
  const t = useMessages("color-picker", colorPickerMessages, labels ?? inheritedLabels);
  const channel = channelIn(space, channelProp ?? SPACE_CHANNELS[space][2]);

  return (
    <UiColorPickerChannelInput
      {...props}
      channel={channel}
      aria-label={ariaLabel ?? t(channel)}
      className={withClasses(
        className,
        "h-8 w-16 min-w-0 rounded-full border border-border bg-card px-2 text-center font-mono text-xs pointer-coarse:text-base text-foreground tabular-nums shadow-xs outline-none",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
      )}
    />
  );
}

export type ColorPickerSwatchesProps = ComponentProps<typeof UiColorPickerSwatches> & {
  /** Localized accessible label overrides for the preset swatch list. */
  labels?: Partial<typeof colorPickerMessages>;
};

/** Keyboard-navigable preset swatch list (`listbox`) inside `ColorPicker`. */
export function ColorPickerSwatches({
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerSwatchesProps) {
  const { labels: inheritedLabels } = useContext(ColorPickerContext);
  const t = useMessages("color-picker", colorPickerMessages, labels ?? inheritedLabels);

  return (
    <UiColorPickerSwatches
      {...props}
      aria-label={ariaLabel ?? t("swatches")}
      className={withClasses(className, "flex flex-wrap items-center gap-1.5 outline-none")}
    />
  );
}

export type ColorPickerSwatchItemProps = ComponentProps<typeof UiColorPickerSwatchItem>;

/** Selectable preset color button rendered inside `ColorPickerSwatches`. */
export function ColorPickerSwatchItem({
  className,
  style,
  ...props
}: ColorPickerSwatchItemProps) {
  return (
    <UiColorPickerSwatchItem
      {...props}
      style={withStyle(style, {
        backgroundImage: `linear-gradient(var(--color-picker-color), var(--color-picker-color)), ${CHECKERBOARD_BG}`,
        backgroundSize: "100% 100%, 8px 8px",
      })}
      className={withClasses(
        className,
        "size-6 shrink-0 cursor-pointer rounded-md border border-border shadow-xs outline-none",
        "transition-[scale,box-shadow] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:scale-108 active:scale-(--press-scale) motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[selected]:ring-2 data-[selected]:ring-foreground data-[selected]:ring-offset-2 data-[selected]:ring-offset-card",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    />
  );
}

export type ColorPickerEyeDropperProps = ComponentProps<typeof UiColorPickerEyeDropper> & {
  /** Localized accessible label overrides for the screen eye-dropper button. */
  labels?: Partial<typeof colorPickerMessages>;
};

/** Optional screen eye-dropper trigger; hidden automatically when unsupported by the browser. */
export function ColorPickerEyeDropper({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerEyeDropperProps) {
  const { labels: inheritedLabels } = useContext(ColorPickerContext);
  const t = useMessages("color-picker", colorPickerMessages, labels ?? inheritedLabels);

  return (
    <UiColorPickerEyeDropper
      {...props}
      aria-label={ariaLabel ?? t("eyeDropper")}
      className={withClasses(
        className,
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        CHIP,
        "transition-[border-color,background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[unsupported]:hidden data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    >
      {children ?? <Pipette className="size-3.5" aria-hidden="true" />}
    </UiColorPickerEyeDropper>
  );
}

export type ColorPickerPopoverProps = PopoverProps;

/** Optional floating popover wrapper composing Fader UI's `Popover` inside `ColorPicker`. */
export function ColorPickerPopover(props: ColorPickerPopoverProps) {
  return <Popover {...props} />;
}

export type ColorPickerTriggerProps = PopoverTriggerProps & {
  /** Localized accessible label overrides for the color swatch trigger button. */
  labels?: Partial<typeof colorPickerMessages>;
};

/** Compact swatch button that opens `ColorPickerContent` in an anchored popover. */
export function ColorPickerTrigger({
  labels,
  className,
  children,
  disabled,
  "aria-label": ariaLabel,
  ...props
}: ColorPickerTriggerProps) {
  const { labels: inheritedLabels } = useContext(ColorPickerContext);
  const pickerDisabled = useContext(ColorPickerDisabledContext);
  const t = useMessages("color-picker", colorPickerMessages, labels ?? inheritedLabels);

  return (
    <PopoverTrigger
      {...props}
      disabled={disabled || pickerDisabled}
      aria-label={ariaLabel ?? (children === undefined ? t("trigger") : undefined)}
      // On its own the swatch is the trigger's icon, so the trigger is a circle and the swatch
      // a round dot inside it. With a label, the start padding sets a leading swatch dot
      // concentric with the pill's rounded end and the label ends clear of the other end.
      className={withClasses(
        className,
        "rounded-full",
        children === undefined ? "size-9 p-0" : "h-9 gap-2 ps-2 pe-4",
      )}
    >
      {children ?? <ColorPickerSwatch className="size-5 rounded-full" />}
    </PopoverTrigger>
  );
}

export type ColorPickerContentProps = Omit<PopoverContentProps, "sideOffset"> & {
  /**
   * Gap between the trigger and the popover, in pixels.
   * @defaultValue 8
   */
  sideOffset?: number;
};

/** Anchored popover panel holding color picker controls with directional popup spring motion. */
export function ColorPickerContent({ className, style, ...props }: ColorPickerContentProps) {
  const { color } = useContext(ColorPickerContext);
  const colorStyle = color
    ? ({ "--color-picker-color": color } as CSSProperties)
    : undefined;

  return (
    <PopoverContent
      {...props}
      style={
        typeof style === "function"
          ? (state) => ({ ...colorStyle, ...style(state) })
          : colorStyle
            ? { ...colorStyle, ...style }
            : style
      }
      className={withClasses(className, "w-72 gap-3 p-3.5")}
    />
  );
}
