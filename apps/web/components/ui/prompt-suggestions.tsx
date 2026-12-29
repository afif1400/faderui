"use client";

import { createRovingFocus, definePrimitive, elements } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { type ComponentProps, type ReactNode, type Ref, useLayoutEffect, useRef, useState } from "react";
import { EASE_OUT, SPRING_LAYOUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { cn } from "@/lib/utils";

/** Default English labels for PromptSuggestions. */
export const promptSuggestionsMessages = {
  groupLabel: "Suggested prompts",
  chosen: "Sent: {prompt}",
  notTaken: "Could not use that suggestion",
};

/** One suggested prompt: plain text, or an object with its own id, prompt and icon. */
export type PromptSuggestion =
  | string
  | {
      /** Unique id; an agent picks it by this id or by its label. Default: the label */
      id?: string;
      /** Text on the pill. */
      label: string;
      /** Full prompt passed to `onSelect`, when it is longer than the label. Default: the label */
      prompt?: string;
      /** Icon before the label. */
      icon?: ReactNode;
    };

/** How the pills sit: wrapped onto more lines, or in one row that scrolls sideways. */
export type PromptSuggestionsLayout = "wrap" | "scroll";

type Normalized = { id: string; label: string; prompt: string; icon?: ReactNode };

const normalize = (suggestions: PromptSuggestion[]): Normalized[] =>
  suggestions.map((item) =>
    typeof item === "string"
      ? { id: item, label: item, prompt: item }
      : { id: item.id ?? item.label, label: item.label, prompt: item.prompt ?? item.label, icon: item.icon },
  );

type PromptSuggestionsPrimitiveOptions = {
  suggestions: PromptSuggestion[];
  layout: PromptSuggestionsLayout;
  disabled?: boolean;
  onPick?: (prompt: string, suggestion: { id: string; label: string }, byPerson: boolean) => unknown;
};

const words = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();
const keyOf = (suggestions: PromptSuggestion[]) => normalize(suggestions).map((item) => item.id).join("\u0000");

const promptSuggestionsPrimitive = definePrimitive({
  name: "prompt-suggestions",
  options: {
    suggestions: "value",
    layout: "string",
    disabled: "boolean",
    onPick: "action",
  },
  // The pill chosen last; the pills still on offer are its `items`.
  controlled: ["chosen", "disabled"],
  state: (options: PromptSuggestionsPrimitiveOptions) => ({
    chosen: null as string | null,
    /** Pills chosen from this set, which have left. */
    gone: [] as string[],
    disabled: Boolean(options.disabled),
    focused: null as string | null,
  }),
  sync: (options: PromptSuggestionsPrimitiveOptions) => ({ disabled: Boolean(options.disabled) }),
  api: (context) => {
    // A new set of suggestions, like the follow-ups to the next reply, starts whole again.
    let set = keyOf(context.options().suggestions);
    context.onOptions((options) => {
      const next = keyOf(options.suggestions);
      if (next === set) return;
      set = next;
      context.store.set({ gone: [], chosen: null });
    });

    const roving = createRovingFocus(context, {
      slot: "item",
      key: "focused",
      orientation: () => (context.options().layout === "scroll" ? "horizontal" : "both"),
      loop: () => false,
      focusable: (item) => !context.store.get().gone.includes(item.key),
    });

    const offered = () => {
      const { gone } = context.store.get();
      return normalize(context.options().suggestions).filter((item) => !gone.includes(item.id));
    };

    return {
      roving,
      items: () => offered().map(({ id, label }) => ({ value: id, label })),
      /** Picks a suggestion by its id or label; it is sent and leaves the row. */
      select: (suggestion: string, event?: Event) => {
        const { disabled, onPick } = context.options();
        if (disabled) throw new Error("Prompt suggestions are disabled.");
        const wanted = words(String(suggestion ?? ""));
        const list = offered();
        const found = list.find((item) => words(item.id) === wanted || words(item.label) === wanted);
        if (!found) {
          throw new Error(
            `No suggestion "${String(suggestion)}". Its suggestions: ${list.map((item) => item.label).join(", ") || "none"}.`,
          );
        }
        if (onPick?.(found.prompt, { id: found.id, label: found.label }, event !== undefined) === false) {
          throw new Error("The app did not take the suggestion.");
        }
        // Focus on the chosen pill moves to its neighbour, so it is not lost with it.
        const pills = elements(context, "item").filter((part) => !context.store.get().gone.includes(part.key));
        const index = pills.findIndex((part) => part.key === found.id);
        const hadFocus = pills[index]?.el === document.activeElement;
        context.store.set({ gone: [...context.store.get().gone, found.id], chosen: found.id });
        if (hadFocus) {
          const neighbour = pills[index + 1] ?? pills[index - 1];
          (neighbour?.el as HTMLElement | undefined)?.focus();
        }
        return true;
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "toolbar",
      keys: { none: "Each pill handles the arrow keys itself." },
      state: (state) => ({ chosen: state.chosen, gone: state.gone, disabled: state.disabled }),
      attrs: (state) => ({
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    item: slot<{ value: string }>({
      focus: "roving",
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        tabindex: part.api.roving.tabIndex(state, part),
        disabled: state.disabled ? "" : undefined,
      }),
      press: ({ api, key }, event) => {
        try {
          api.select(key, event);
        } catch {}
      },
      on: {
        keydown: (event, { el, api }) => {
          if (el) api.roving.keydown(event as KeyboardEvent, el as HTMLElement);
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
  agent: {
    actions: ["select"],
    items: (api) => api.items(),
  },
});

type PromptSuggestionsHandle = ReturnType<typeof usePrimitive<typeof promptSuggestionsPrimitive>>;

/** One pill. It leaves on a short lift and blur, and goes inert the moment it starts to. */
function Pill({
  handle,
  item,
  layout,
  ref,
}: {
  handle: PromptSuggestionsHandle;
  item: Normalized;
  layout: PromptSuggestionsLayout;
  ref?: Ref<HTMLButtonElement>;
}) {
  const present = useIsPresent();
  const { reduced } = useMotionPresets();
  const leave = reduced
    ? { opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }
    : { opacity: 0, y: -10, scale: 0.92, filter: "blur(4px)", transition: { duration: 0.24, ease: EASE_OUT } };
  const leaving = { "data-leaving": present ? undefined : "" };
  return usePart(
    handle,
    "item",
    { value: item.id },
    {
      ref,
      inert: !present,
      "aria-hidden": present ? undefined : true,
      title: item.label,
      ...leaving,
      render: (
        <motion.button
          layout={reduced ? false : "position"}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          exit={leave}
          transition={reduced ? { duration: 0.16, ease: EASE_OUT } : { ...SPRING_LAYOUT, opacity: { duration: 0.2, ease: EASE_OUT } }}
        />
      ),
      className: cn(
        "inline-flex h-9 min-w-0 shrink-0 cursor-pointer select-none items-center gap-2 rounded-full px-4 text-sm text-foreground",
        CHIP,
        layout === "scroll" ? "max-w-72" : "max-w-full",
        "transition-[background-color,border-color,color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-border disabled:hover:bg-[color:var(--mat-face)]",
        // The chosen pill fills for the moment it lifts away.
        "data-[leaving]:border-transparent data-[leaving]:bg-foreground data-[leaving]:text-background",
      ),
      children: (
        <>
          {item.icon ? (
            <span aria-hidden="true" className="inline-flex shrink-0 text-muted-foreground [&_svg]:size-4">
              {item.icon}
            </span>
          ) : null}
          <span className="truncate">{item.label}</span>
        </>
      ),
    },
    "button",
  );
}

export type PromptSuggestionsProps = Omit<ComponentProps<"div">, "children" | "onSelect"> & {
  /** Prompts to offer, as text or `{ id, label, prompt, icon }`. A new set brings back every pill. */
  suggestions: PromptSuggestion[];
  /** Called with the prompt and its suggestion when one is chosen; return `false` to keep it, and the choice fails. */
  onSelect?: (prompt: string, suggestion: { id: string; label: string }) => unknown;
  /** Wrap the pills onto more lines, or keep one row that scrolls sideways with faded edges. Default: "wrap" */
  layout?: PromptSuggestionsLayout;
  /** Blocks choosing, for people and agents. Default: false */
  disabled?: boolean;
  /** Play a soft click when a pill is chosen. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof promptSuggestionsMessages>;
};

/**
 * Starter and follow-up prompts as pills that wrap, or sit in one row that
 * scrolls sideways with faded edges. The arrow keys move between them, and a
 * chosen pill fills and lifts away while the rest close the gap. An agent
 * lists the suggestions and picks one.
 */
export function PromptSuggestions({
  suggestions,
  onSelect,
  layout = "wrap",
  disabled = false,
  sound = false,
  labels,
  className,
  ...props
}: PromptSuggestionsProps) {
  const t = useMessages("prompt-suggestions", promptSuggestionsMessages, labels);
  const playClick = useSound(clickSound, { enabled: sound });
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [said, setSaid] = useState("");

  const handle = usePrimitive(promptSuggestionsPrimitive, {
    suggestions,
    layout,
    disabled,
    onPick: (prompt, suggestion, byPerson) => {
      const taken = onSelect?.(prompt, suggestion);
      if (taken === false) {
        setSaid(t("notTaken"));
        return false;
      }
      setSaid(t("chosen", { prompt: suggestion.label }));
      // A person hears their pick; an agent's never makes a sound.
      if (byPerson) playClick();
      return taken;
    },
  });

  // Fades show only on an edge that has more to scroll to.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (layout !== "scroll" || !el) return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      const at = Math.abs(el.scrollLeft);
      setEdges({ start: at > 1, end: at < max - 1 });
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [layout]);

  const fade = 28;
  const mask =
    layout === "scroll"
      ? `linear-gradient(to right, transparent, #000 ${edges.start ? fade : 0}px, #000 calc(100% - ${edges.end ? fade : 0}px), transparent)`
      : undefined;

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      "aria-label": props["aria-label"] ?? t("groupLabel"),
      "aria-orientation": layout === "scroll" ? "horizontal" : undefined,
      className: cn("relative min-w-0", className),
      children: (state) => {
        const items = normalize(suggestions).filter((item) => !state.gone.includes(item.id));
        const pills = (
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((item) => (
              <Pill key={item.id} handle={handle} item={item} layout={layout} />
            ))}
          </AnimatePresence>
        );
        return (
          <>
            {layout === "scroll" ? (
              <div
                ref={scroller}
                className="-my-2 overflow-x-auto overscroll-x-contain py-2 [scroll-padding-inline:2rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{ maskImage: mask, WebkitMaskImage: mask }}
              >
                <div className="flex w-max gap-2 px-0.5">{pills}</div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">{pills}</div>
            )}
            <span className="sr-only" aria-live="polite">
              {said}
            </span>
          </>
        );
      },
    },
    "div",
  );
}
