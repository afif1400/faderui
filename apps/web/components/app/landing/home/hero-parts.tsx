"use client";

import { AnimatePresence, animate, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslations } from "use-intl";
import { NameInCode } from "@/components/app/library/name-in-code";
import { useLive } from "@/components/app/library/use-live";
import { cells } from "@/components/previews/cells";
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@/components/ui/slider";
import { componentPath } from "@/lib/component-paths";
import { EASE_OUT } from "@/lib/ease";
import { useTouchCapable } from "@/lib/hooks/use-touch-capable";
import { useMotionPresets } from "@/lib/motion";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/**
 * One thing on the desk: a component at work, which wears the look the controls
 * set. Its name in code shows above it under a mouse, and opens its page. By
 * default it is the library's small version of that component.
 */
export function Piece({
  slugs,
  at,
  plate,
  awake,
  drags,
  className,
  children,
}: {
  slugs: string[];
  /** Its place in the wave a change makes, counted from the controls outwards. */
  at: number;
  /** Lies on a card, for a component without one of its own. */
  plate?: boolean;
  /** One of the controls: always in use. */
  awake?: boolean;
  /** Follows a finger, so it would stop one that scrolls the page. */
  drags?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const { live, handlers } = useLive<HTMLDivElement>();
  const canTouch = useTouchCapable();
  const small = children ? undefined : cells[slugs[0]];
  // With nothing to press in it, all of it opens its page.
  const still = Boolean(small?.still);
  const inUse = awake || (!still && (live || (canTouch && !drags)));
  // The same element every time: React would drop the server's HTML of a piece that renders again before its code is here.
  const content = useMemo(() => (small ? <small.Component /> : children), [small, children]);
  return (
    <div {...handlers} style={{ "--at": at } as CSSProperties} className={cn("desk-piece group/piece", plate && "desk-plate")}>
      <div
        className={cn(
          "absolute inset-x-0 -top-5 z-[1] flex justify-between px-1 pointer-coarse:pointer-events-none",
          still ? "bottom-0" : "h-5",
        )}
      >
        {slugs.map((slug) => (
          <Link
            key={slug}
            href={componentPath("components", slug)}
            prefetch={false}
            // Tab goes through the controls. The other pieces can be cut off by the window, and Browse leads to them all.
            tabIndex={awake ? undefined : -1}
            className={cn(
              "rounded-sm font-mono text-[13px] leading-5 tracking-[-0.02em] text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/piece:opacity-100 focus-visible:opacity-100 focus-visible:outline-offset-0",
              still ? "flex-1" : "hover:text-foreground",
            )}
          >
            <NameInCode slug={slug} />
          </Link>
        ))}
      </div>
      {/* A list that keeps the wheel to itself in an app would stop the whole page here. */}
      <div inert={!inUse} className={cn("[&_*]:overscroll-y-auto!", className)}>
        {content}
      </div>
    </div>
  );
}

/** What a control was before the AI changed it, crossed out. A press puts it back. */
function OldValue({ children, onPutBack }: {
  /** The old value, or nothing when the AI didn't touch it. */
  children: string | undefined;
  onPutBack: () => void;
}) {
  const t = useTranslations("Landing.hero.desk");
  const { reduced, swap } = useMotionPresets();
  const away = reduced ? { opacity: 0 } : { opacity: 0, x: 12 };
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    // It goes away once pressed, so focus that is on it moves to the control on the same card.
    if (button.matches(":focus")) {
      button.closest("[data-control]")?.querySelector<HTMLElement>("input, [role=slider]")?.focus({ preventScroll: true });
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
          className="relative cursor-pointer rounded-sm font-normal text-muted-foreground transition-colors duration-150 hover:text-foreground any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2.5"
        >
          <s className="decoration-[1.5px]">{children}</s>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/** A control of the desk: what it sets, where it stands, and where it stood before the AI. */
export function Control({ ref, label, value, old, onPutBack, children }: {
  ref?: Ref<HTMLDivElement>;
  label: string;
  value: string;
  old: string | undefined;
  onPutBack: () => void;
  children: ReactNode;
}) {
  return (
    <div ref={ref} data-control="" className="flex flex-col">
      <div className="flex items-baseline justify-between text-[15px] leading-none font-medium tracking-[-0.01em]">
        <span>{label}</span>
        <span className="flex gap-1.5 tabular-nums">
          <OldValue onPutBack={onPutBack}>{old}</OldValue>
          <span className={old === undefined ? "text-muted-foreground" : "text-(color:--ai-ink)"}>{value}</span>
        </span>
      </div>
      {children}
    </div>
  );
}

// The cap travels so the eye can follow it from where it was left. It is the one
// long move on the screen, so it has its own time on the site's curve.
const GLIDE_S = 0.9;
/** A drag snaps from stop to stop. */
const SNAP_S = 0.12;

const CAP = "h-14 w-6 rounded-[9px]";

/**
 * The library's Slider with a fader's cap, which also shows what the AI did: an
 * orange cap, and a hollow one where the person left it.
 */
export function Fader({
  label,
  value,
  before,
  max,
  travels,
  onValueChange,
}: {
  label: string;
  value: number;
  /** Where the person left it, while the AI's change stands. */
  before: number | undefined;
  max: number;
  /** Glides to its new place. A hand is followed at once. */
  travels: boolean;
} & Pick<ComponentProps<typeof Slider<number>>, "onValueChange">) {
  const { reduced } = useMotionPresets();
  const track = useRef<HTMLDivElement>(null);
  const cap = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const shown = useRef(value / max);

  // The hollow cap waits for the real one to come back, and goes at once when a person moves on.
  const [left, setLeft] = useState(before);
  if (before !== undefined && before !== left) setLeft(before);
  if (before === undefined && left !== undefined && !(travels && value === left)) setLeft(undefined);

  // Drawn with transforms alone from one running number, so the cap, the fill and
  // the trail between the caps never part.
  useLayoutEffect(() => {
    const to = value / max;
    const start = left === undefined ? to : left / max;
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
      duration: travels ? GLIDE_S : SNAP_S,
      ease: EASE_OUT,
      onUpdate: draw,
      onComplete: arrive,
    });
    return () => run.stop();
  }, [value, max, before, left, travels, reduced]);

  return (
    <Slider<number> aria-label={label} value={value} min={0} max={max} onValueChange={onValueChange} sound>
      {/* On a touch screen only the cap takes the finger, so the page still scrolls from the rest. */}
      <SliderControl className="h-16 py-0 pointer-coarse:pointer-events-none">
        <SliderTrack ref={track} className="h-1.5 bg-foreground/12 shadow-none">
          <span
            ref={fill}
            style={{ transform: `scaleX(${value / max})` }}
            className="absolute inset-0 origin-left rounded-full bg-foreground"
          />
          {left === undefined ? null : (
            <>
              <span ref={trail} className="absolute inset-0 origin-left bg-(--ai)" />
              <span
                style={{ left: `${(left / max) * 100}%` }}
                className={cn(
                  CAP,
                  "absolute top-1/2 -translate-1/2 bg-card shadow-[0_0_0_5px_var(--card),inset_0_0_0_1.5px_color-mix(in_oklab,var(--foreground)_45%,transparent)]",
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
              "border-0 bg-foreground shadow-[0_0_0_5px_var(--card)] hover:scale-100 data-[dragging]:scale-100 data-[dragging]:shadow-[0_0_0_5px_var(--card)] has-[:focus-visible]:outline-offset-4 pointer-coarse:pointer-events-auto",
              "after:absolute after:inset-x-1.5 after:top-1/2 after:-mt-px after:h-0.5 after:rounded-full after:bg-background",
              before !== undefined && "bg-(--ai) after:bg-(--on-ai)",
            )}
          />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}
