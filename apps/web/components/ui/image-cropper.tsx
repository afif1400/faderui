"use client";

import { cropImage } from "@ui-sdk/react/image";
import {
  ImageCropper as UiImageCropper,
  ImageCropperFlip as UiImageCropperFlip,
  ImageCropperGrid as UiImageCropperGrid,
  ImageCropperHandle as UiImageCropperHandle,
  ImageCropperImage as UiImageCropperImage,
  ImageCropperRotate as UiImageCropperRotate,
  ImageCropperSelection as UiImageCropperSelection,
  ImageCropperViewport as UiImageCropperViewport,
  ImageCropperZoom as UiImageCropperZoom,
} from "@ui-sdk/react/image-cropper";
import { FlipHorizontal2, FlipVertical2, RotateCw } from "lucide-react";
import { type ComponentProps, createContext, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { cropImage };
export type {
  CropImageOptions,
  ImageCrop,
  ImageRotation,
  ImageSource,
} from "@ui-sdk/react/image";

/** Stable corner or edge position for `ImageCropperHandle`. */
export type ImageCropperHandlePosition = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
/** Stable crop overlay geometry supported by `ImageCropper`. */
export type ImageCropperShape = NonNullable<ComponentProps<typeof UiImageCropper>["shape"]>;
/** Stable interaction mode supported by `ImageCropper`. */
export type ImageCropperMode = NonNullable<ComponentProps<typeof UiImageCropper>["mode"]>;
/** Stable mirror axis for `ImageCropperFlip`. */
export type ImageCropperFlipDirection = "horizontal" | "vertical";

/** Default English accessible labels for `ImageCropper` controls and resize handles. */
export const imageCropperMessages = {
  cropperLabel: "Image cropper",
  selectionLabel: "Crop selection",
  zoomLabel: "Zoom",
  rotateLabel: "Rotate 90 degrees clockwise",
  flipHorizontalLabel: "Flip horizontally",
  flipVerticalLabel: "Flip vertically",
  handleNw: "Top-left resize handle",
  handleN: "Top edge resize handle",
  handleNe: "Top-right resize handle",
  handleE: "Right edge resize handle",
  handleSe: "Bottom-right resize handle",
  handleS: "Bottom edge resize handle",
  handleSw: "Bottom-left resize handle",
  handleW: "Left edge resize handle",
};

const HANDLE_MESSAGE_KEY: Record<ImageCropperHandlePosition, keyof typeof imageCropperMessages> = {
  nw: "handleNw",
  n: "handleN",
  ne: "handleNe",
  e: "handleE",
  se: "handleSe",
  s: "handleS",
  sw: "handleSw",
  w: "handleW",
};

type CropperTranslator = (
  key: keyof typeof imageCropperMessages,
  values?: Record<string, string | number>,
) => string;

const ImageCropperMessagesContext = createContext<CropperTranslator>(
  (key) => imageCropperMessages[key],
);

export type ImageCropperProps = Omit<
  ComponentProps<typeof UiImageCropper>,
  "controller" | "debug"
> & {
  /** Play subtle tactile tick audio when a crop adjustment commits. The first crop, set as the image loads, is silent. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for selection, handles, zoom, rotate, and flip controls. */
  labels?: Partial<typeof imageCropperMessages>;
};

/**
 * Interactive image cropper isolating UI SDK's experimental image cropper behind stable Fader UI props.
 * Supports box and frame modes, aspect ratios, keyboard nudging, zoom, rotation, flipping, and `cropImage` export.
 */
export function ImageCropper({
  sound = false,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  onCropCommit,
  className,
  children,
  ...props
}: ImageCropperProps) {
  const t = useMessages("imageCropper", imageCropperMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.7 });

  return (
    <ImageCropperMessagesContext.Provider value={t}>
      <UiImageCropper
        {...props}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : t("cropperLabel"))}
        aria-labelledby={ariaLabelledBy}
        onCropCommit={(crop, details) => {
          onCropCommit?.(crop, details);
          if (sound && details.reason !== "image-load") playTick();
        }}
        className={withClasses(
          className,
          "flex w-full flex-col gap-3 data-[disabled]:opacity-50",
        )}
      >
        {children}
      </UiImageCropper>
    </ImageCropperMessagesContext.Provider>
  );
}

export type ImageCropperViewportProps = ComponentProps<typeof UiImageCropperViewport>;

/** Bounded framing container displaying the image, crop selection, rule-of-thirds grid, and handles. */
export function ImageCropperViewport({ className, ...props }: ImageCropperViewportProps) {
  return (
    <UiImageCropperViewport
      {...props}
      className={withClasses(
        className,
        "relative w-full overflow-hidden rounded-xl border border-border bg-surface-3 select-none touch-none",
        "data-[mode=box]:aspect-[var(--image-cropper-aspect-ratio,32/21)]",
        "data-[mode=frame]:aspect-square data-[mode=frame]:p-6 data-[mode=frame]:bg-[#09090b]/90",
        "data-[dragging]:cursor-grabbing data-[disabled]:cursor-not-allowed",
      )}
    />
  );
}

export type ImageCropperImageProps = ComponentProps<typeof UiImageCropperImage>;

/** Underlying image element transformed and positioned by `ImageCropper`. */
export function ImageCropperImage({ className, ...props }: ImageCropperImageProps) {
  return (
    <UiImageCropperImage
      {...props}
      className={withClasses(className, "pointer-events-none block size-full select-none object-contain")}
    />
  );
}

export type ImageCropperSelectionProps = ComponentProps<typeof UiImageCropperSelection>;

/** Draggable and keyboard-operable crop region that dims the surrounding image. */
export function ImageCropperSelection({
  "aria-label": ariaLabel,
  className,
  ...props
}: ImageCropperSelectionProps) {
  const t = useContext(ImageCropperMessagesContext);

  return (
    <UiImageCropperSelection
      {...props}
      aria-label={ariaLabel ?? t("selectionLabel")}
      className={withClasses(
        className,
        "border border-white/95 shadow-[0_0_0_100vmax_rgb(0_0_0/0.55)] outline-none",
        "data-[shape=circle]:rounded-full",
        "focus-visible:border-fader-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
      )}
    />
  );
}

export type ImageCropperGridProps = ComponentProps<typeof UiImageCropperGrid> & {
  /** Keep rule-of-thirds guides visible even when not dragging. Default: false */
  alwaysVisible?: boolean;
};

/** Rule-of-thirds alignment overlay rendered inside `ImageCropperSelection`. */
export function ImageCropperGrid({
  alwaysVisible = false,
  className,
  style,
  ...props
}: ImageCropperGridProps) {
  const gridBackground =
    "linear-gradient(to right, transparent calc(33.333% - 0.5px), rgb(255 255 255 / 0.65) 0 calc(33.333% + 0.5px), transparent 0 calc(66.666% - 0.5px), rgb(255 255 255 / 0.65) 0 calc(66.666% + 0.5px), transparent 0), linear-gradient(to bottom, transparent calc(33.333% - 0.5px), rgb(255 255 255 / 0.65) 0 calc(33.333% + 0.5px), transparent 0 calc(66.666% - 0.5px), rgb(255 255 255 / 0.65) 0 calc(66.666% + 0.5px), transparent 0)";

  return (
    <UiImageCropperGrid
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-150 ease-[var(--ease-fader-out)] motion-reduce:transition-none",
        alwaysVisible ? "opacity-75 data-[dragging]:opacity-100" : "opacity-0 data-[dragging]:opacity-100",
      )}
      style={(state) => ({
        backgroundImage: gridBackground,
        ...(typeof style === "function" ? style(state) : style),
      })}
    />
  );
}

export type ImageCropperHandleProps = ComponentProps<typeof UiImageCropperHandle>;

/** Edge or corner handle placed beside `ImageCropperSelection` inside `ImageCropperViewport` to resize the crop. */
export function ImageCropperHandle({
  position,
  "aria-label": ariaLabel,
  className,
  ...props
}: ImageCropperHandleProps) {
  const t = useContext(ImageCropperMessagesContext);

  return (
    <UiImageCropperHandle
      {...props}
      position={position}
      aria-label={ariaLabel ?? t(HANDLE_MESSAGE_KEY[position])}
      className={withClasses(
        className,
        "group/handle size-6 -translate-x-1/2 -translate-y-1/2 outline-none",
        "after:absolute after:inset-[7px] after:rounded-xs after:border after:border-black/45 after:bg-white after:shadow-xs after:content-['']",
        "after:transition-[scale,background-color] after:duration-[var(--spring-press-duration)] after:ease-[var(--spring-press)]",
        "hover:after:scale-115 data-[dragging]:after:scale-120 data-[dragging]:after:bg-fader-accent",
        "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
        "motion-reduce:after:transition-none motion-reduce:hover:after:scale-100 motion-reduce:data-[dragging]:after:scale-100",
      )}
    />
  );
}

export type ImageCropperZoomProps = ComponentProps<typeof UiImageCropperZoom>;

/** Native range slider controlling crop magnification from 1x up to `maxZoom`. */
export function ImageCropperZoom({
  "aria-label": ariaLabel,
  className,
  ...props
}: ImageCropperZoomProps) {
  const t = useContext(ImageCropperMessagesContext);

  return (
    <UiImageCropperZoom
      {...props}
      aria-label={ariaLabel ?? t("zoomLabel")}
      className={withClasses(
        className,
        // An 8 px track inside a see-through border, so a press just above or below it still counts.
        "-m-2 h-6 w-[calc(100%+1rem)] cursor-pointer appearance-none rounded-full border-8 border-transparent bg-surface-3 bg-clip-padding accent-fader-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45",
      )}
    />
  );
}

const CONTROL_BUTTON_CLASS =
  `inline-flex h-8 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-foreground transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)] hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 ${CHIP}`;

// The default icon-only buttons are circles, like the Button `icon` size.
const ICON_ONLY_CLASS = "w-8 px-0";

export type ImageCropperRotateProps = ComponentProps<typeof UiImageCropperRotate>;

/** Button that rotates the image and crop selection 90 degrees clockwise. */
export function ImageCropperRotate({
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: ImageCropperRotateProps) {
  const t = useContext(ImageCropperMessagesContext);

  return (
    <UiImageCropperRotate
      {...props}
      aria-label={ariaLabel ?? (children === undefined ? t("rotateLabel") : undefined)}
      className={withClasses(className, CONTROL_BUTTON_CLASS, children === undefined && ICON_ONLY_CLASS)}
    >
      {children ?? <RotateCw aria-hidden="true" className="size-3.5" />}
    </UiImageCropperRotate>
  );
}

export type ImageCropperFlipProps = ComponentProps<typeof UiImageCropperFlip>;

/** Button that mirrors the image horizontally or vertically while preserving the selected crop. */
export function ImageCropperFlip({
  direction = "horizontal",
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: ImageCropperFlipProps) {
  const t = useContext(ImageCropperMessagesContext);

  return (
    <UiImageCropperFlip
      {...props}
      direction={direction}
      aria-label={
        ariaLabel ??
        (children === undefined
          ? t(direction === "vertical" ? "flipVerticalLabel" : "flipHorizontalLabel")
          : undefined)
      }
      className={withClasses(className, CONTROL_BUTTON_CLASS, children === undefined && ICON_ONLY_CLASS)}
    >
      {children ??
        (direction === "vertical" ? (
          <FlipVertical2 aria-hidden="true" className="size-3.5" />
        ) : (
          <FlipHorizontal2 aria-hidden="true" className="size-3.5" />
        ))}
    </UiImageCropperFlip>
  );
}
