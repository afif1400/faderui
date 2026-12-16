"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ACCORDION_EXIT_MS, ACCORDION_SPRING, EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { dismissSound } from "@/lib/sounds/dismiss";
import { cn } from "@/lib/utils";

/** Default English labels for Alert. */
export const alertMessages = {
  info: "Information",
  success: "Success",
  warning: "Warning",
  destructive: "Error",
  dismiss: "Dismiss",
};

export type AlertTone = "info" | "success" | "warning" | "destructive";

type AlertReason = "close-press" | "imperative";

type AlertPrimitiveOptions = {
  open?: boolean;
  defaultOpen?: boolean;
  tone: AlertTone;
  dismissible: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<AlertReason>) => void;
};

const alertPrimitive = definePrimitive({
  name: "alert",
  options: {
    open: "boolean",
    defaultOpen: "boolean",
    tone: "string",
    dismissible: "boolean",
    onOpenChange: "callback",
  },
  controlled: ["open", "tone", "dismissible"],
  state: (options: AlertPrimitiveOptions) => ({
    open: options.open ?? options.defaultOpen ?? true,
    tone: options.tone,
    dismissible: options.dismissible,
  }),
  sync: (options: AlertPrimitiveOptions) => ({
    tone: options.tone,
    dismissible: options.dismissible,
    ...(options.open !== undefined ? { open: options.open } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    return {
      /** Closes the alert. */
      dismiss: (event?: Event) => {
        if (!context.store.get().open) throw new Error("This alert is already dismissed.");
        return change("open", false, { reason: event ? "close-press" : "imperative", event });
      },
    };
  },
  slots: (slot) => ({
    // The root stays on the page when the alert closes. A live region has to be
    // there before its text arrives, or a reopened alert may not be announced.
    root: slot({
      // Problems interrupt; news waits until the screen reader is free.
      role: (state) => (state.tone === "warning" || state.tone === "destructive" ? "alert" : "status"),
      roles: ["alert", "status"],
      state: (state) => ({ open: state.open, tone: state.tone, dismissible: state.dismissible }),
      attrs: (state) => ({
        "data-tone": state.tone,
        "data-open": state.open ? "" : undefined,
        "data-closed": state.open ? undefined : "",
      }),
    }),
    title: slot({}),
    description: slot({}),
    dismiss: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api, store }, event) => {
        // A second click while the alert leaves has nothing left to do.
        if (store.get().open) api.dismiss(event);
      },
    }),
  }),
  agent: { actions: ["dismiss"], shown: (state) => state.dismissible && state.open },
});

type FixedAlertOptions = { open: boolean; tone: AlertTone; dismissible: boolean };
const readAlert = ({ open, tone, dismissible }: FixedAlertOptions) => ({ open, tone, dismissible });

// UI SDK fixes a primitive's actions when it is defined, so an alert that cannot
// be dismissed, or already is, answers an agent through this one, which has nothing to call. Both
// sit on the same elements and `shown` picks one, so an alert can become dismissible
// in place: a new element would lose the live region and the color change.
const fixedAlertPrimitive = definePrimitive({
  name: "alert",
  options: { open: "boolean", tone: "string", dismissible: "boolean" },
  controlled: ["open", "tone", "dismissible"],
  state: readAlert,
  sync: readAlert,
  api: () => ({}),
  slots: (slot) => ({ root: slot({}), title: slot({}), description: slot({}) }),
  agent: { actions: [], shown: (state) => !state.dismissible || !state.open },
});

const {
  Root: AlertRoot,
  Title: TitlePart,
  Description: DescriptionPart,
  Dismiss: DismissPart,
} = createParts(alertPrimitive, {
  root: "div",
  title: "div",
  description: "div",
  dismiss: "button",
});

const {
  Root: FixedRoot,
  Title: FixedTitle,
  Description: FixedDescription,
} = createParts(fixedAlertPrimitive, { root: "div", title: "div", description: "div" });

// Mixed into the card color, not transparent, so a patterned page never shows
// through the text.
const SURFACE_CLASSES: Record<AlertTone, string> = {
  info: "border-sky/25 bg-[color-mix(in_oklab,var(--sky)_6%,var(--card))]",
  success: "border-success/25 bg-[color-mix(in_oklab,var(--success)_6%,var(--card))]",
  warning: "border-warning/40 bg-[color-mix(in_oklab,var(--warning)_9%,var(--card))]",
  destructive: "border-destructive/25 bg-[color-mix(in_oklab,var(--destructive)_6%,var(--card))]",
};

const ICON_CLASSES: Record<AlertTone, string> = {
  info: "text-sky",
  success: "text-success",
  // The plain token is too light for a thin line on a light page.
  warning: "text-[color-mix(in_oklab,var(--warning)_75%,var(--foreground))]",
  destructive: "text-destructive",
};

const RING = "M10 1.75a8.25 8.25 0 1 1 0 16.5a8.25 8.25 0 1 1 0-16.5";

/** The strokes of each tone's icon, in the order a pen would draw them. */
const STROKES: Record<AlertTone, string[]> = {
  info: [RING, "M10 6.4v.01", "M10 9.4v4.3"],
  success: [RING, "M6.6 10.4l2.4 2.4l4.5-5.1"],
  warning: ["M10 2.4l8 14.2h-16z", "M10 7.6v4", "M10 14.2v.01"],
  destructive: [RING, "M7.3 7.3l5.4 5.4", "M12.7 7.3l-5.4 5.4"],
};

/** Seconds one stroke of the icon takes to draw, and how much later the next one starts. */
const DRAW_S = 0.34;
const DRAW_STEP_S = 0.14;

function ToneIcon({ tone }: { tone: AlertTone }) {
  const { reduced, swap } = useMotionPresets();
  return (
    <AnimatePresence mode="popLayout">
      <motion.svg
        key={tone}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
        transition={swap}
        className={cn("size-5", ICON_CLASSES[tone])}
      >
        {STROKES[tone].map((d, index) => (
          <motion.path
            key={d}
            d={d}
            // The server cannot know about reduced motion and sends an undrawn line,
            // so the full length is set here too, at once.
            initial={{ opacity: 0, pathLength: reduced ? 1 : 0 }}
            animate={{ opacity: 1, pathLength: 1 }}
            transition={{
              duration: reduced ? 0 : DRAW_S,
              ease: EASE_OUT,
              delay: reduced ? 0 : index * DRAW_STEP_S,
              opacity: { duration: 0.01, delay: reduced ? 0 : index * DRAW_STEP_S },
            }}
          />
        ))}
      </motion.svg>
    </AnimatePresence>
  );
}

/** The space a column layout keeps after the alert, so closing can take it back too. */
function gapAfter(root: HTMLElement) {
  if (!root.parentElement) return 0;
  const { display, flexDirection, rowGap } = getComputedStyle(root.parentElement);
  const column = display.includes("grid") || (display.includes("flex") && flexDirection.startsWith("column"));
  return column ? Number.parseFloat(rowGap) || 0 : 0;
}

function AlertSurface({
  open,
  tone,
  root,
  onGone,
  children,
}: {
  open: boolean;
  tone: AlertTone;
  root: { current: HTMLElement | null };
  onGone: (gone: boolean) => void;
  children: ReactNode;
}) {
  const { reduced } = useMotionPresets();

  useEffect(() => {
    if (open) onGone(false);
  }, [open, onGone]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    el.style.marginBottom = open ? "" : `${-gapAfter(el)}px`;
    // The focused button leaves with the alert. Its place on the page stays,
    // so Tab goes on from there instead of from the top.
    if (!open && el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [open, root]);

  const exit = { duration: ACCORDION_EXIT_MS / 1000, ease: EASE_OUT };
  return (
    <AnimatePresence initial={false} onExitComplete={() => onGone(true)}>
      {open ? (
        <motion.div
          key="surface"
          initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
          exit={reduced ? { opacity: 0, transition: exit } : { opacity: 0, height: 0, transition: exit }}
          transition={reduced ? exit : ACCORDION_SPRING}
          className="overflow-hidden"
        >
          <motion.div
            initial={reduced ? false : { scale: 0.97, filter: "blur(4px)" }}
            animate={reduced ? undefined : { scale: 1, filter: "blur(0px)" }}
            exit={reduced ? undefined : { scale: 0.97, filter: "blur(4px)", transition: exit }}
            transition={ACCORDION_SPRING}
            className={cn(
              "flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm text-foreground transition-[background-color,border-color] duration-200",
              SURFACE_CLASSES[tone],
            )}
          >
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export type AlertProps = Omit<ComponentProps<"div">, "children" | "role" | "tabIndex"> & {
  /** What the message is about; warning and destructive interrupt a screen reader, the others wait. Default: "info" */
  tone?: AlertTone;
  /** Show a dismiss button and let an agent dismiss the alert. Default: false */
  dismissible?: boolean;
  /** Whether the alert shows, when the app controls it. */
  open?: boolean;
  /** Whether the alert shows at first. Default: true */
  defaultOpen?: boolean;
  /** Callback fired when the alert is dismissed, with its change details; `details.cancel()` keeps it open. */
  onOpenChange?: (open: boolean, details: ChangeDetails<AlertReason>) => void;
  /** Icon in place of the tone's own; `null` shows none. */
  icon?: ReactNode;
  /** Play a soft dismiss sound when a person or an agent dismisses the alert; closing it with `open` is silent. Default: false */
  sound?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof alertMessages>;
  /** The message: `AlertTitle`, `AlertDescription` and `AlertActions`. */
  children?: ReactNode;
};

/**
 * Inline callout with a tone, an icon that draws itself, optional actions, and
 * a dismiss that folds the alert out of the layout. An agent can read its tone,
 * text and open state, press its buttons, and dismiss it.
 */
export function Alert({
  tone = "info",
  dismissible = false,
  open,
  defaultOpen,
  onOpenChange,
  icon,
  sound = false,
  labels,
  className,
  children,
  ref,
  ...props
}: AlertProps) {
  const t = useMessages("alert", alertMessages, labels);
  const playDismiss = useSound(dismissSound, { enabled: sound });
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMemo(() => mergeRefs(ref, rootRef), [ref]);
  const [gone, setGone] = useState(!(open ?? defaultOpen ?? true));

  return (
    <AlertRoot
      {...props}
      ref={setRoot}
      tone={tone}
      dismissible={dismissible}
      open={open}
      defaultOpen={open === undefined ? defaultOpen : undefined}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (!next && !details.canceled) playDismiss();
      }}
      tabIndex={-1}
      render={(part, state) => (
        <FixedRoot {...part} open={state.open} tone={state.tone} dismissible={state.dismissible} />
      )}
      className={(state) =>
        cn(
          "w-full outline-none transition-[margin-bottom] duration-(--accordion-exit-ms) ease-(--ease-fader-out) motion-reduce:transition-none",
          // Closed, only the live region is left: out of the flow, so it keeps no gap.
          !state.open && gone && "pointer-events-none absolute size-px overflow-hidden",
          className,
        )
      }
    >
      {(state) => (
        <AlertSurface open={state.open} tone={state.tone} root={rootRef} onGone={setGone}>
          {icon === null ? null : (
            <span className="relative flex size-5 shrink-0 items-center justify-center [&>svg]:size-5">
              {icon ?? <ToneIcon tone={state.tone} />}
            </span>
          )}
          <span className="sr-only">{t(state.tone)}</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
          {state.dismissible ? (
            <DismissPart
              aria-label={t("dismiss")}
              className={cn(
                "group/dismiss -my-1 -mr-1.5 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                "hover:bg-foreground/8 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <X
                aria-hidden="true"
                className="size-4 transition-[rotate] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)] group-hover/dismiss:rotate-90 motion-reduce:group-hover/dismiss:rotate-0"
              />
            </DismissPart>
          ) : null}
        </AlertSurface>
      )}
    </AlertRoot>
  );
}

export type AlertTitleProps = ComponentProps<"div">;

/** Headline of an `Alert`; it also names the alert for an agent. */
export function AlertTitle({ className, ...props }: AlertTitleProps) {
  return <TitlePart render={<FixedTitle />} {...props} className={cn("font-medium leading-5 text-foreground", className)} />;
}

export type AlertDescriptionProps = ComponentProps<"div">;

/** Supporting text of an `Alert`. */
export function AlertDescription({ className, ...props }: AlertDescriptionProps) {
  return <DescriptionPart render={<FixedDescription />} {...props} className={cn("leading-5 text-muted-foreground", className)} />;
}

export type AlertActionsProps = ComponentProps<"div">;

/** Row of buttons or links under the text of an `Alert`. */
export function AlertActions({ className, ...props }: AlertActionsProps) {
  return <div {...props} className={cn("mt-2 flex flex-wrap items-center gap-2", className)} />;
}
