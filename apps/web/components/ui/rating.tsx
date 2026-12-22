"use client";

import { Rating as UiRating, RatingItem as UiRatingItem } from "@ui-sdk/react/rating";
import { Star } from "lucide-react";
import { type ComponentProps, createContext, useCallback, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

/** Default English accessible labels for `Rating` choices and read-only readouts. */
export const ratingMessages = {
  valueLabel: "{value} of {max} stars",
  readOnlyLabel: "Rated {value} out of {max}",
};

export type RatingSize = "sm" | "md" | "lg";
export type RatingTone = "accent" | "warning";

type RatingStyleContextValue = {
  size: RatingSize;
  tone: RatingTone;
};

const RatingStyleContext = createContext<RatingStyleContextValue>({
  size: "md",
  tone: "accent",
});

const STAR_SIZE_CLASSES: Record<RatingSize, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
};

const TONE_CLASSES: Record<RatingTone, string> = {
  accent: "fill-fader-accent text-fader-accent",
  warning: "fill-warning text-warning",
};

export type RatingProps = Omit<
  ComponentProps<typeof UiRating>,
  "controller" | "debug" | "getValueLabel"
> & {
  /**
   * Names a score, for each star's radio and for a read-only rating. Replaces `labels`.
   * @defaultValue the `labels` messages, like "2 of 5 stars", or "Rated 4.2 out of 5" when read-only
   */
  getValueLabel?: (value: number, max: number) => string;
  /** Star icon dimensions. Default: "md" */
  size?: RatingSize;
  /** Fill color token for active stars. Default: "accent" */
  tone?: RatingTone;
  /** Play ascending tactile tick audio when a rating is picked. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for star radios and read-only scores. */
  labels?: Partial<typeof ratingMessages>;
};

/**
 * Interactive star rating isolating UI SDK's experimental rating primitive behind Fader UI props.
 * Supports whole and half stars, hover previews, read-only averages, and localized accessible labels.
 */
export function Rating({
  size = "md",
  tone = "accent",
  sound = false,
  labels,
  max = 5,
  readOnly,
  getValueLabel,
  onValueChange,
  className,
  children,
  ...props
}: RatingProps) {
  const t = useMessages("rating", ratingMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound });

  const resolvedValueLabel = useCallback(
    (value: number, total: number) => {
      if (getValueLabel) return getValueLabel(value, total);
      return t(readOnly ? "readOnlyLabel" : "valueLabel", { value, max: total });
    },
    [getValueLabel, readOnly, t],
  );

  return (
    <RatingStyleContext.Provider value={{ size, tone }}>
      <UiRating
        {...props}
        max={max}
        readOnly={readOnly}
        getValueLabel={resolvedValueLabel}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (details.canceled) return;
          if (sound) {
            const pitch = next === null ? 0.82 : 0.9 + (next / Math.max(1, max)) * 0.35;
            playTick({ pitch });
          }
        }}
        className={withClasses(
          className,
          "inline-flex items-center gap-1",
          "data-[disabled]:opacity-45",
        )}
      >
        {children ?? <RatingItem />}
      </UiRating>
    </RatingStyleContext.Provider>
  );
}

export type RatingItemProps = ComponentProps<typeof UiRatingItem>;

/** Individual star slot inside `Rating`, supporting fractional `--rating-fill` rendering. */
export function RatingItem({ className, children, ...props }: RatingItemProps) {
  const { size, tone } = useContext(RatingStyleContext);
  const iconSize = STAR_SIZE_CLASSES[size];

  return (
    <UiRatingItem
      {...props}
      className={withClasses(
        className,
        "group/star relative inline-flex shrink-0 items-center justify-center rounded-sm text-border-strong",
        "transition-[scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "data-[highlighted]:scale-110 motion-reduce:transition-none motion-reduce:data-[highlighted]:scale-100",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        "any-pointer-coarse:[&>button]:before:absolute any-pointer-coarse:[&>button]:before:inset-x-0 any-pointer-coarse:[&>button]:before:-inset-y-2",
        "[&>button]:cursor-pointer [&>button]:outline-none data-[disabled]:[&>button]:cursor-not-allowed data-[readonly]:[&>button]:cursor-default",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <span className="relative inline-flex items-center justify-center" aria-hidden="true">
            <Star
              strokeWidth={1.75}
              className={cn(iconSize, "fill-surface-3/60 text-border-strong")}
            />
            <span
              className="pointer-events-none absolute inset-0 inline-flex items-center justify-center overflow-hidden"
              style={{ clipPath: "inset(0 calc((1 - var(--rating-fill, 0)) * 100%) 0 0)" }}
            >
              <Star strokeWidth={1.75} className={cn(iconSize, TONE_CLASSES[tone])} />
            </span>
          </span>
        )
      }
    </UiRatingItem>
  );
}
