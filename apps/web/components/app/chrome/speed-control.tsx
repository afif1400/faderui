"use client";

import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover";
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from "@ui-sdk/react/slider";
import { Gauge } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { usePathname } from "@/lib/navigation";
import { SPEED_MAX, SPEED_MIN, setSiteSpeed, useSiteSpeed } from "@/lib/site-speed";
import { type OpenChange, POPUP_MOTION_CLASS, usePanelMotion } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";

const REDUCED = "(prefers-reduced-motion: reduce)";
const POPOVER_PANEL = '[data-slot="popover-content"]';

export const SPEED_PRESETS = [0.2, 0.5, 1, 1.5] as const;

export const formatSpeed = (speed: number) => `${speed.toFixed(1)}×`;

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether the system asks for reduced motion. False on the server and in the
 * first client render, so hydration matches; the `motion-reduce:hidden`
 * classes keep the control out of sight until then.
 */
export function useReducedMotionQuery() {
  return useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);
}

/**
 * The fader: 0.1× to 2× in steps of 0.1, the fade as its fill. Arrow keys
 * step, Home and End go to the ends, and a double click returns to 1×.
 * `large` is the home page's desk fader: a taller track and cap.
 */
export function SpeedSlider({ className, large = false }: { className?: string; large?: boolean }) {
  const t = useTranslations("Chrome.speed");
  const speed = useSiteSpeed();
  return (
    <Slider
      value={speed}
      min={SPEED_MIN}
      max={SPEED_MAX}
      step={0.1}
      format={formatSpeed}
      onValueChange={(value) => setSiteSpeed(value as number)}
      className={cn("min-w-0", className)}
    >
      <SliderControl
        onDoubleClick={() => setSiteSpeed(1)}
        className={cn(
          "relative flex cursor-grab touch-none items-center data-dragging:cursor-grabbing",
          large ? "h-10" : "h-7",
        )}
      >
        {/* A tick at each 0.1 step: nineteen steps between the ends. */}
        <SliderTrack
          className={cn(
            "relative w-full rounded-[4px] [background:repeating-linear-gradient(90deg,var(--border-strong)_0_1px,transparent_1px_100%)_0_0/calc(100%/19)_100%,var(--surface-3)]",
            large ? "h-1.5" : "h-1",
          )}
        >
          <SliderIndicator className="h-full rounded-[4px] [background:var(--fade)]" />
          <SliderThumb
            aria-label={t("label")}
            className={cn(
              large ? "h-8 w-4 rounded-[5px]" : "h-[22px] w-3 rounded-[4px]",
              "border border-foreground/55 bg-[linear-gradient(180deg,#fff,#e9e6e2)] shadow-[0_2px_6px_rgb(0_0_0/0.45),inset_0_-1px_0_rgb(0_0_0/0.12)]",
              // The apricot line across the cap, as on a desk fader.
              "after:absolute after:inset-x-0.5 after:top-1/2 after:-mt-px after:h-0.5 after:rounded-[1px] after:bg-accent",
              "outline-offset-3 has-focus-visible:outline-2 has-focus-visible:outline-accent",
            )}
          />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}

/** One-click speed preset pills (e.g. 0.2×, 0.5×, 1.0×). */
export function SpeedPresets({
  presets = SPEED_PRESETS,
  className,
}: {
  presets?: readonly number[];
  className?: string;
}) {
  const t = useTranslations("Chrome.speed");
  const speed = useSiteSpeed();
  return (
    <fieldset
      aria-label={t("presets")}
      className={cn("inline-flex items-center gap-1 rounded-[10px] border border-border bg-surface-2/70 p-0.5", className)}
    >
      {presets.map((preset) => {
        const active = Math.abs(speed - preset) < 0.01;
        return (
          <button
            key={preset}
            type="button"
            aria-pressed={active}
            onClick={() => setSiteSpeed(preset)}
            className={cn(
              "h-7 cursor-pointer rounded-[7px] px-2 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
              active
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {formatSpeed(preset)}
          </button>
        );
      })}
    </fieldset>
  );
}

/** Shows the speed, and puts it back to 1× when pressed. */
export function SpeedValue({ className }: { className?: string }) {
  const t = useTranslations("Chrome.speed");
  const value = formatSpeed(useSiteSpeed());
  return (
    <button
      type="button"
      onClick={() => setSiteSpeed(1)}
      aria-label={t("reset", { value })}
      title={t("resetHint")}
      className={cn(
        "inline-grid h-7 min-w-14 cursor-pointer place-items-center rounded-lg bg-surface-2 px-2 text-[13px] font-semibold tabular-nums text-foreground transition-colors hover:bg-surface-3",
        className,
      )}
    >
      {value}
    </button>
  );
}

/**
 * Compact 1-click slow-mo toggle for component preview toolbars: toggles
 * between 0.2× slow motion and 1.0× normal speed right beside Replay / Expand.
 */
export function SpeedQuickToggle({ className }: { className?: string }) {
  const t = useTranslations("Chrome.speed");
  const reduced = useReducedMotionQuery();
  const speed = useSiteSpeed();
  if (reduced) return null;
  const isSlow = speed < 0.99;
  return (
    <button
      type="button"
      aria-pressed={isSlow}
      aria-label={isSlow ? t("slowMoOn") : t("slowMoOff")}
      title={isSlow ? t("slowMoOn") : t("slowMoOff")}
      onClick={() => setSiteSpeed(isSlow ? 1 : 0.2)}
      className={cn(
        "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors motion-reduce:hidden",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        isSlow
          ? "border-accent/45 bg-accent/12 text-foreground"
          : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
        className,
      )}
    >
      <Gauge aria-hidden="true" className={cn("size-3.5", isSlow ? "text-accent" : "text-muted-foreground")} />
      <span>{isSlow ? formatSpeed(speed) : t("slowMoLabel")}</span>
    </button>
  );
}

/**
 * The top bar's Speed control: a compact chip showing the active playback rate
 * that opens a popover with 1-click presets (0.2×, 0.5×, 1.0×, 1.5×) and the
 * fine-grained desk fader. Hidden when reduced motion is active, and waits on
 * the homepage until the hero DeskFader scrolls out of view (`data-home-speed`).
 */
export function SpeedControl() {
  const t = useTranslations("Chrome.speed");
  const reduced = useReducedMotionQuery();
  const home = usePathname() === "/" ? "" : undefined;
  const speed = useSiteSpeed();
  const value = formatSpeed(speed);
  const [open, setOpen] = useState(false);
  const motion = usePanelMotion(open, { panel: POPOVER_PANEL });

  if (reduced) return null;

  const isAdjusted = Math.abs(speed - 1) > 0.01;

  return (
    <Popover
      onOpenChange={(next: boolean, details: OpenChange) => {
        motion.change(next, details);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        data-home-speed={home}
        aria-label={t("chip", { value })}
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border bg-card pr-2.5 pl-2 text-[13px] font-semibold tabular-nums text-foreground transition-colors motion-reduce:hidden",
          "hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          isAdjusted ? "border-accent/50" : "border-border",
        )}
      >
        <span aria-hidden="true" className="size-3.5 rounded-[4px] [background:var(--fade)]" />
        <span>{value}</span>
      </PopoverTrigger>
      <PopoverContent
        ref={motion.ref}
        side="bottom"
        align="end"
        sideOffset={8}
        collisionPadding={16}
        initialFocus={(): HTMLElement | null =>
          document.querySelector('[data-slot="popover-content"] [data-slot="slider-thumb"] input')
        }
        className={cn(
          "w-[min(280px,calc(100vw-32px))] rounded-[14px] border border-border-strong bg-card px-4 py-3.5 text-foreground shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] outline-none",
          POPUP_MOTION_CLASS,
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <PopoverTitle className="text-sm font-semibold">{t("title")}</PopoverTitle>
          <SpeedValue />
        </div>
        <PopoverDescription className="mt-1 block text-[12.5px] text-ink-3">
          {t("description")}
        </PopoverDescription>
        <SpeedPresets className="mt-3 grid w-full grid-cols-4" />
        <SpeedSlider className="mt-3 w-full" />
      </PopoverContent>
    </Popover>
  );
}
