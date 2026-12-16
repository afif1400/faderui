"use client";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  createCollapsibleController,
} from "@ui-sdk/react/collapsible";
import { Children, type ComponentProps, type CSSProperties, type ReactNode, useId, useRef, useState } from "react";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { applyOpenChange } from "@/lib/ui-sdk-disclosure";
import { cn } from "@/lib/utils";

// The card grows with `translate` alone. The detail lies at its final place from
// the first frame, behind a window as tall as itself. Closed, the window sits
// higher by its own height, so only a strip as deep as the corner shows, and that
// strip is the card's own bottom edge. Opening slides the window down while the
// detail inside moves up by the same amount: the edge travels and the detail
// stands still. Nothing is scaled, so corners, borders and text never distort,
// and nothing is measured. Each closing value ends a hair off the opening's start,
// so a close in mid-opening plays its own exit and not a shortened reverse.

/** How far the detail reaches up into the closed card: the corner's radius. */
const OVERLAP = "[--overlap:1rem]";

const TIMING = cn(
  "[transition-duration:var(--spring-layout-duration)] [transition-timing-function:var(--spring-layout)]",
  "group-data-ending-style/detail:[transition-duration:calc(var(--spring-layout-duration)*0.6)]",
  "group-data-ending-style/detail:[transition-timing-function:var(--ease-fader-out)]",
);

/** The travelling edge: the window and the shadow under it. */
const EDGE = cn(
  TIMING,
  "[translate:0_0] [transition-property:translate,opacity]",
  "motion-safe:group-data-starting-style/detail:[translate:0_calc(var(--overlap)-100%)]",
  "motion-safe:group-data-ending-style/detail:[translate:0_calc(var(--overlap)-100%+0.01px)]",
);

/** The detail's equal and opposite move, which keeps it still. */
const HELD = cn(
  TIMING,
  "[translate:0_0] [transition-property:translate]",
  "motion-safe:group-data-starting-style/detail:[translate:0_calc(100%-var(--overlap))]",
  "motion-safe:group-data-ending-style/detail:[translate:0_calc(100%-var(--overlap)-0.01px)]",
);

/** Each block of detail settles a moment after the one above it, and leaves with the rest. */
const ROW = cn(
  TIMING,
  "[translate:0_0] [transition-property:translate,opacity]",
  "[transition-delay:calc(var(--spring-layout-duration)*0.12*var(--row))] group-data-ending-style/detail:[transition-delay:0ms]",
  "motion-safe:group-data-starting-style/detail:opacity-0 motion-safe:group-data-starting-style/detail:[translate:0_-0.75rem]",
  "motion-safe:group-data-ending-style/detail:[opacity:0.001] motion-safe:group-data-ending-style/detail:[translate:0_-0.375rem]",
);

export type ExpandableCardProps = Omit<
  ComponentProps<typeof Collapsible>,
  "title" | "children" | "className" | "controller" | "render"
> & {
  /** Runs when the card wants to open or close; `details.cancel()` stops it. `details.reason` is "trigger-press" for the card's button, and "imperative" for Escape, a press outside, focus moving past the card, and an agent, whose `details.source` is "agent". */
  onOpenChange?: ComponentProps<typeof Collapsible>["onOpenChange"];
  /** The card's heading. It names the button that opens the card. */
  title: ReactNode;
  /** One line under the title, shown open and closed. */
  summary?: ReactNode;
  /** Icon, image or figure before the title. Decorative: it is hidden from assistive technology. */
  media?: ReactNode;
  /** The detail. Each top-level child settles in after the one above it. */
  children: ReactNode;
  /** Heading level of the title. Default: 3 */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Close on a press outside, or when focus moves past the card. Escape always closes. Default: true */
  dismissible?: boolean;
  /** Play a soft tick on open and close. Default: false */
  sound?: boolean;
  /** Classes for the card's root. */
  className?: string;
};

/**
 * A card that grows in place to show more, and shrinks back. It grows over what
 * follows it, so the rest of the page never moves.
 */
export function ExpandableCard({
  title,
  summary,
  media,
  children,
  headingLevel = 3,
  dismissible = true,
  sound = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled,
  className,
  ref,
  ...props
}: ExpandableCardProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [rootRefs] = useState(() => mergeRefs<HTMLDivElement>(rootRef, ref));
  const [controller] = useState(createCollapsibleController);
  const [shown, setShown] = useState(defaultOpen);
  const open = openProp ?? shown;
  const playTick = useSound(tickSound, { enabled: sound });
  const Heading = `h${headingLevel}` as const;

  // UI SDK puts focus back on the button when the card closes around it.
  useDismiss(open && !disabled, () => controller.close(), rootRef, {
    outsidePress: dismissible,
    focusOutside: dismissible,
  });

  return (
    <Collapsible
      {...props}
      ref={rootRefs}
      controller={controller}
      open={open}
      disabled={disabled}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (details.canceled) return;
        applyOpenChange(setShown, next, details);
        playTick({ pitch: next ? 1.08 : 0.92 });
      }}
      className={cn(
        "relative isolate w-full data-[disabled]:opacity-60",
        // Above its neighbours for as long as any detail shows, the closing included.
        "has-[>[data-slot=collapsible-panel]:not([hidden])]:z-30",
        OVERLAP,
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 rounded-2xl border border-border bg-card" />

      <Heading className="relative z-10 m-0 font-sans">
        <CollapsibleTrigger
          aria-labelledby={`${id}-title`}
          aria-describedby={summary ? `${id}-summary` : undefined}
          className={cn(
            "group/trigger flex w-full cursor-pointer select-none items-center gap-4 rounded-2xl p-4 text-left",
            "focus-visible:outline-2 focus-visible:-outline-offset-6 focus-visible:outline-ring",
            "data-[disabled]:cursor-not-allowed",
          )}
        >
          {media ? (
            <span aria-hidden="true" className="flex shrink-0">
              {media}
            </span>
          ) : null}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span id={`${id}-title`} className="text-[15px] font-medium leading-snug text-foreground">
              {title}
            </span>
            {summary ? (
              <span id={`${id}-summary`} className="text-sm font-normal leading-snug text-muted-foreground">
                {summary}
              </span>
            ) : null}
          </span>
          <TurningMark />
        </CollapsibleTrigger>
      </Heading>

      <CollapsiblePanel
        className={cn(
          "group/detail absolute inset-x-0 top-[calc(100%-var(--overlap))] opacity-100",
          // Reduced motion: the detail fades at its full size. globals.css zeroes
          // every transition there, so these durations are marked important.
          "motion-reduce:[transition-property:opacity] motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0",
          "motion-reduce:[transition-duration:var(--accordion-exit-ms)]!",
        )}
      >
        {/* Shows the shadow below the card only, so it never darkens the closed part. */}
        <div aria-hidden="true" className="absolute inset-0 [clip-path:inset(0_-4rem_-6rem_-4rem)]">
          <div
            className={cn(
              EDGE,
              "size-full rounded-b-2xl shadow-[0_38px_40px_-32px_rgb(0_0_0/0.45)]",
              "group-data-starting-style/detail:opacity-0 group-data-ending-style/detail:opacity-0",
            )}
          />
        </div>
        <div className={cn(EDGE, "relative overflow-hidden rounded-b-2xl")}>
          <div className={cn(HELD, "border-x border-border bg-card px-4 pt-[calc(var(--overlap)+0.25rem)] pb-5")}>
            <div className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground">
              {Children.toArray(children).map((child, index) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: the wrapper stands for a position, and the child keeps its own key.
                  key={index}
                  className={ROW}
                  style={{ "--row": Math.min(index, 5) } as CSSProperties}
                >
                  {child}
                </div>
              ))}
            </div>
          </div>
          {/* The bottom edge, which rides with the window. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-(--overlap) rounded-b-2xl border border-t-0 border-border"
          />
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

/** A plus that turns into a close mark. */
function TurningMark() {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-muted-foreground",
        "transition-[color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "group-hover/trigger:text-foreground group-data-[open]/trigger:text-foreground",
        "motion-safe:group-active/trigger:scale-(--press-scale) group-data-[disabled]/trigger:text-muted-foreground",
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className={cn(
          "size-4 [transition-property:rotate] [transition-duration:var(--spring-layout-duration)] [transition-timing-function:var(--spring-layout)]",
          "group-data-[open]/trigger:rotate-[135deg]",
        )}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <path d="M8 3.5v9M3.5 8h9" />
      </svg>
    </span>
  );
}
