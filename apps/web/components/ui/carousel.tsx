"use client";

import {
  Carousel as UiCarousel,
  CarouselContent as UiCarouselContent,
  CarouselIndicator as UiCarouselIndicator,
  CarouselIndicatorGroup as UiCarouselIndicatorGroup,
  CarouselItem as UiCarouselItem,
  CarouselNext as UiCarouselNext,
  CarouselPlayToggle as UiCarouselPlayToggle,
  CarouselPrevious as UiCarouselPrevious,
  CarouselViewport as UiCarouselViewport,
  type CarouselController,
  createCarouselController,
  type CarouselOrientation,
} from "@ui-sdk/react/carousel";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
} from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useContext,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createCarouselController };
export type {
  CarouselAlign,
  CarouselController,
  CarouselIndicatorGroupState,
  CarouselIndicatorState,
  CarouselItemState,
  CarouselOrientation,
  CarouselPageChangeReason,
  CarouselPlayToggleState,
  CarouselSlidesPerPage,
  CarouselState,
  CarouselStepState,
} from "@ui-sdk/react/carousel";

/** Default English accessible labels for `Carousel` controls and indicators. */
export const carouselMessages = {
  carouselLabel: "Carousel",
  previousSlide: "Previous slide",
  nextSlide: "Next slide",
  indicatorsLabel: "Slide navigation",
  slideNumber: "Go to slide {page}",
  playRotation: "Start automatic slide rotation",
  pauseRotation: "Pause automatic slide rotation",
};

type CarouselTranslator = (
  key: keyof typeof carouselMessages,
  values?: Record<string, string | number>,
) => string;

type CarouselContextValue = {
  orientation: CarouselOrientation;
  t: CarouselTranslator;
};

const CarouselContext = createContext<CarouselContextValue | null>(null);

// The messages of the carousel each controller drives, so parts placed outside it use its `labels`.
const linkedMessages = new WeakMap<CarouselController, CarouselTranslator>();
const linkedListeners = new Set<() => void>();

function subscribeToLinkedMessages(listener: () => void) {
  linkedListeners.add(listener);
  return () => {
    linkedListeners.delete(listener);
  };
}

function linkMessages(controller: CarouselController, t: CarouselTranslator) {
  linkedMessages.set(controller, t);
  for (const listener of linkedListeners) listener();
  return () => {
    if (linkedMessages.get(controller) === t) linkedMessages.delete(controller);
    for (const listener of linkedListeners) listener();
  };
}

/** The carousel around a part, or for a part outside one, the messages of the carousel its `controller` drives. */
function useCarouselContext(controller?: CarouselController): CarouselContextValue {
  const nearest = useContext(CarouselContext);
  const linked = useSyncExternalStore(
    subscribeToLinkedMessages,
    () => (controller ? linkedMessages.get(controller) : undefined),
    () => undefined,
  );
  const own = useMessages("carousel", carouselMessages);
  return nearest ?? { orientation: "horizontal", t: linked ?? own };
}

export type CarouselProps = ComponentProps<typeof UiCarousel> & {
  /** Play subtle tactile tick audio when the active slide page changes. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for controls, indicators, and autoplay toggle. */
  labels?: Partial<typeof carouselMessages>;
};

/**
 * Smooth native-scrolling carousel built on `@ui-sdk/react/carousel`.
 * Supports horizontal and vertical layouts, looping, keyboard arrow paging, indicators, reduced motion, and opt-in sound.
 */
export function Carousel({
  orientation = "horizontal",
  sound = false,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  onPageChange,
  controller,
  className,
  children,
  ...props
}: CarouselProps) {
  const t = useMessages("carousel", carouselMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.75 });

  useLayoutEffect(() => (controller ? linkMessages(controller, t) : undefined), [controller, t]);

  return (
    <CarouselContext.Provider value={{ orientation, t }}>
      <UiCarousel
        {...props}
        controller={controller}
        orientation={orientation}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : t("carouselLabel"))}
        aria-labelledby={ariaLabelledBy}
        onPageChange={(next, details) => {
          onPageChange?.(next, details);
          if (details.canceled) return;
          if (sound) {
            playTick({ pitch: details.reason === "previous-press" ? 0.94 : 1.04 });
          }
        }}
        className={withClasses(className, "relative flex w-full flex-col gap-3")}
      >
        {children}
      </UiCarousel>
    </CarouselContext.Provider>
  );
}

export type CarouselViewportProps = ComponentProps<typeof UiCarouselViewport>;

/** Scroll-snapping viewport window that receives touch swipes, pointer drags, and arrow keys. */
export function CarouselViewport({ className, ...props }: CarouselViewportProps) {
  return (
    <UiCarouselViewport
      {...props}
      className={withClasses(
        className,
        "w-full overflow-hidden rounded-xl scrollbar-hide",
        "data-[dragging]:cursor-grabbing",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    />
  );
}

export type CarouselContentProps = ComponentProps<typeof UiCarouselContent>;

/** Flex track holding `CarouselItem` slides horizontally or vertically. */
export function CarouselContent({ className, ...props }: CarouselContentProps) {
  return (
    <UiCarouselContent
      {...props}
      className={withClasses(
        className,
        "flex gap-4 data-[orientation=vertical]:h-full data-[orientation=vertical]:flex-col",
      )}
    />
  );
}

export type CarouselItemProps = ComponentProps<typeof UiCarouselItem>;

/** Individual slide inside `CarouselContent`, sized cleanly with `overflow-clip` for loop stability. */
export function CarouselItem({ className, ...props }: CarouselItemProps) {
  return (
    <UiCarouselItem
      {...props}
      className={withClasses(className, "min-w-0 shrink-0 grow-0 basis-full overflow-clip")}
    />
  );
}

const STEP_BUTTON_CLASS =
  `inline-flex size-9 shrink-0 cursor-pointer select-none items-center justify-center rounded-full text-foreground transition-[background-color,border-color,color,opacity,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)] hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:active:scale-100 ${CHIP}`;

export type CarouselPreviousProps = ComponentProps<typeof UiCarouselPrevious>;

/** Navigation button that moves `Carousel` to the previous page. */
export function CarouselPrevious({
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: CarouselPreviousProps) {
  const { orientation, t } = useCarouselContext(props.controller);

  return (
    <UiCarouselPrevious
      {...props}
      aria-label={ariaLabel ?? t("previousSlide")}
      className={withClasses(className, STEP_BUTTON_CLASS)}
    >
      {children ??
        (orientation === "vertical" ? (
          <ChevronUp aria-hidden="true" className="size-4" />
        ) : (
          <ChevronLeft aria-hidden="true" className="size-4" />
        ))}
    </UiCarouselPrevious>
  );
}

export type CarouselNextProps = ComponentProps<typeof UiCarouselNext>;

/** Navigation button that moves `Carousel` to the next page. */
export function CarouselNext({
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: CarouselNextProps) {
  const { orientation, t } = useCarouselContext(props.controller);

  return (
    <UiCarouselNext
      {...props}
      aria-label={ariaLabel ?? t("nextSlide")}
      className={withClasses(className, STEP_BUTTON_CLASS)}
    >
      {children ??
        (orientation === "vertical" ? (
          <ChevronDown aria-hidden="true" className="size-4" />
        ) : (
          <ChevronRight aria-hidden="true" className="size-4" />
        ))}
    </UiCarouselNext>
  );
}

export type CarouselIndicatorGroupProps = ComponentProps<typeof UiCarouselIndicatorGroup>;

/** Tablist container grouping `CarouselIndicator` buttons with single-tab-stop arrow navigation. */
export function CarouselIndicatorGroup({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  ...props
}: CarouselIndicatorGroupProps) {
  const context = useCarouselContext(props.controller);

  return (
    <CarouselContext.Provider value={context}>
      <UiCarouselIndicatorGroup
        {...props}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : context.t("indicatorsLabel"))}
        aria-labelledby={ariaLabelledBy}
        className={withClasses(className, "flex flex-wrap items-center justify-center gap-x-1.5 gap-y-4 pointer-coarse:gap-x-4")}
      />
    </CarouselContext.Provider>
  );
}

export type CarouselIndicatorProps = ComponentProps<typeof UiCarouselIndicator>;

/** Page indicator tab that expands into an accent pill when its page is selected. */
export function CarouselIndicator({
  page,
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: CarouselIndicatorProps) {
  const { t } = useCarouselContext();

  return (
    <UiCarouselIndicator
      {...props}
      page={page}
      aria-label={ariaLabel ?? (page !== undefined ? t("slideNumber", { page }) : undefined)}
      className={withClasses(
        className,
        "relative h-2 w-2 cursor-pointer rounded-full border border-border-strong bg-surface-3 p-0",
        "transition-[width,background-color,border-color] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)]",
        "hover:border-foreground/50 data-[selected]:w-5 data-[selected]:border-fader-accent data-[selected]:bg-fader-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "motion-reduce:transition-none",
        "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2.25",
      )}
    >
      {children ??
        // Without `page`, the number comes from the indicators' order, which only the state has.
        (page === undefined && ariaLabel === undefined
          ? (state) =>
              state.page > 0 ? (
                <span className="sr-only">{t("slideNumber", { page: state.page })}</span>
              ) : null
          : undefined)}
    </UiCarouselIndicator>
  );
}

export type CarouselPlayToggleProps = ComponentProps<typeof UiCarouselPlayToggle>;

/** Button that starts or pauses automatic slide rotation with state-aware localized labels. */
export function CarouselPlayToggle({
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: CarouselPlayToggleProps) {
  const { t } = useCarouselContext(props.controller);

  return (
    <UiCarouselPlayToggle
      {...props}
      aria-label={ariaLabel}
      className={withClasses(className, STEP_BUTTON_CLASS)}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <>
            {state.playing ? (
              <Pause aria-hidden="true" className="size-3.5" />
            ) : (
              <Play aria-hidden="true" className="size-3.5" />
            )}
            <span className="sr-only">
              {state.playing ? t("pauseRotation") : t("playRotation")}
            </span>
          </>
        )
      }
    </UiCarouselPlayToggle>
  );
}

export type CarouselProgressProps = ComponentProps<"div">;

/** Lightweight CSS-driven scroll progress track reading `--carousel-progress` from `Carousel`. */
export function CarouselProgress({ className, ...props }: CarouselProgressProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="carousel-progress"
      {...props}
      className={cn("h-1 w-full overflow-hidden rounded-full bg-surface-3", className)}
    >
      <div
        className="h-full w-full origin-left rounded-full bg-fader-accent will-change-transform"
        style={{ transform: "scaleX(var(--carousel-progress, 0))" }}
      />
    </div>
  );
}
