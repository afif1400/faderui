"use client";

import { AnimatePresence, animate, motion } from "motion/react";
import { type ComponentProps, type MouseEvent, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@/components/ui/slider";
import { componentPath } from "@/lib/component-paths";
import { EASE_OUT } from "@/lib/ease";
import { useMotionPresets } from "@/lib/motion";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { installCommand } from "./install-line";
import { WEIGHT_MAX, WEIGHT_MIN } from "./use-hero-agent";

/** Where a control stops when the AI scrolls to it: clear of the header, and of the bar at the bottom. */
export const REVEAL = "scroll-mt-20 scroll-mb-24";

/** A component by the name you write in code, which opens its page, and its install command. */
export function PartName({ name, slug, className }: { name: string; slug: string; className?: string }) {
  const t = useTranslations("Landing.hero.rows");
  return (
    <span className={cn("group/name flex min-w-0 items-center gap-0.5", className)}>
      <Link
        href={componentPath("components", slug)}
        className="rounded-sm font-mono text-sm font-normal tracking-[-0.01em] text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring group-hover/row:text-foreground md:text-base"
      >
        {`<${name} />`}
      </Link>
      <CopyButton
        text={installCommand(slug)}
        ariaLabel={t("copyInstall", { name })}
        className="size-8 border-transparent bg-transparent opacity-0 group-hover/row:opacity-100 hover:bg-surface-2 focus-visible:opacity-100 pointer-coarse:hidden"
      />
    </span>
  );
}

/** What a setting was before the AI changed it, crossed out. A press puts it back. */
export function OldValue({
  children,
  onPutBack,
}: {
  /** The old value, or nothing when the AI didn't touch it. */
  children: string | undefined;
  onPutBack: () => void;
}) {
  const t = useTranslations("Landing.hero.rows");
  const { reduced, swap } = useMotionPresets();
  const away = reduced ? { opacity: 0 } : { opacity: 0, x: 12 };
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    // It goes away once pressed, so focus that is on it moves to the control in the same row.
    if (button.matches(":focus")) {
      button.closest("li")?.querySelector<HTMLElement>("input, [role=combobox]")?.focus({ preventScroll: true });
    }
    onPutBack();
  };
  return (
    <AnimatePresence initial={false}>
      {children === undefined ? null : (
        <motion.button
          key="old"
          type="button"
          onClick={press}
          aria-label={t("putBack", { value: children })}
          initial={away}
          animate={{ opacity: 1, x: 0 }}
          exit={away}
          transition={swap}
          className="cursor-pointer rounded-sm font-normal text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <s className="decoration-[1.5px]">{children}</s>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

// The cap travels so the eye can follow it from where it was left. It is the one
// long move on the screen, so it has its own time on the site's curve.
export const GLIDE_S = 0.76;
/** A drag snaps from stop to stop. */
export const SNAP_S = 0.12;

const CAP = "h-9.5 w-4 rounded-[6px]";
const at = (weight: number) => (weight - WEIGHT_MIN) / (WEIGHT_MAX - WEIGHT_MIN);

/**
 * The library's Slider with a fader's cap, which also shows what the AI did: an
 * orange cap, and a hollow one where the person left it.
 */
export function WeightFader({
  label,
  weight,
  before,
  ...props
}: {
  label: string;
  weight: { value: number; glides: boolean };
  before: number | undefined;
} & Pick<ComponentProps<typeof Slider<number>>, "onValueChange" | "step">) {
  const { reduced } = useMotionPresets();
  const { value, glides } = weight;
  const track = useRef<HTMLDivElement>(null);
  const cap = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const shown = useRef(at(value));

  // The hollow cap waits for the real one to come back, and goes at once when a person moves on.
  const [left, setLeft] = useState(before);
  if (before !== undefined && before !== left) setLeft(before);
  if (before === undefined && left !== undefined && !(glides && value === left)) setLeft(undefined);

  // Drawn with transforms alone from one running number, so the cap, the fill and
  // the trail between the caps never part.
  useLayoutEffect(() => {
    const to = at(value);
    const start = left === undefined ? to : at(left);
    const width = track.current?.offsetWidth ?? 0;
    const draw = (x: number) => {
      shown.current = x;
      if (cap.current) cap.current.style.transform = x === to ? "" : `translateX(${(x - to) * width}px)`;
      if (fill.current) fill.current.style.transform = `scaleX(${x})`;
      if (trail.current) {
        trail.current.style.transform = `translateX(${Math.min(x, start) * 100}%) scaleX(${Math.abs(x - start)})`;
      }
    };
    const arrive = () => {
      draw(to);
      if (before === undefined) setLeft(undefined);
    };
    if (reduced || shown.current === to) {
      arrive();
      return;
    }
    draw(shown.current);
    const run = animate(shown.current, to, {
      duration: glides ? GLIDE_S : SNAP_S,
      ease: EASE_OUT,
      onUpdate: draw,
      onComplete: arrive,
    });
    return () => run.stop();
  }, [value, before, left, glides, reduced]);

  return (
    <Slider<number>
      {...props}
      aria-label={label}
      value={value}
      min={WEIGHT_MIN}
      max={WEIGHT_MAX}
      sound
      className={REVEAL}
    >
      <SliderControl className="h-12 py-0">
        <SliderTrack ref={track} className="h-1 shadow-none">
          <span
            ref={fill}
            style={{ transform: `scaleX(${at(value)})` }}
            className="absolute inset-0 origin-left rounded-full bg-foreground"
          />
          {left === undefined ? null : (
            <>
              <span ref={trail} className="absolute inset-0 origin-left bg-(--hero-ai)" />
              <span
                style={{ left: `${at(left) * 100}%` }}
                className={cn(
                  CAP,
                  "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 bg-background shadow-[0_0_0_4px_var(--background),inset_0_0_0_1.5px_color-mix(in_oklab,var(--muted-foreground)_70%,transparent)]",
                )}
              />
            </>
          )}
          <SliderThumb
            ref={cap}
            aria-label={label}
            // A fader's cap and not a round thumb: the shape the library is named for.
            className={cn(
              CAP,
              "border-0 bg-foreground shadow-[0_0_0_4px_var(--background)] hover:scale-100 data-[dragging]:scale-100 data-[dragging]:shadow-[0_0_0_4px_var(--background)] has-[:focus-visible]:outline-offset-4",
              "after:absolute after:inset-x-1 after:top-1/2 after:-mt-px after:h-0.5 after:rounded-full after:bg-background",
              before !== undefined && "bg-(--hero-ai) after:bg-(--hero-on-ai)",
            )}
          />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}
