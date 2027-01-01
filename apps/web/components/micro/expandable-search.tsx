"use client";

import { createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useRef } from "react";
import { SPRING_MORPH } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for ExpandableSearch. */
export const expandableSearchMessages = {
  open: "Open search",
  close: "Close search",
  placeholder: "Search...",
  inputLabel: "Search query",
};

type ExpandableSearchPrimitiveOptions = {
  open?: boolean;
  defaultOpen?: boolean;
  query?: string;
  defaultQuery?: string;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (query: string) => void;
  onSubmit?: (query: string) => void;
};

const expandableSearchPrimitive = definePrimitive({
  name: "expandable-search",
  options: {
    open: "boolean",
    defaultOpen: "boolean",
    query: "string",
    defaultQuery: "string",
    disabled: "boolean",
    onOpenChange: "callback",
    onQueryChange: "callback",
    onSubmit: "callback",
  },
  controlled: ["open", "query", "disabled"],
  state: (options: ExpandableSearchPrimitiveOptions) => ({
    open: options.open ?? options.defaultOpen ?? false,
    query: options.query ?? options.defaultQuery ?? "",
    disabled: Boolean(options.disabled),
  }),
  sync: (options: ExpandableSearchPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.open !== undefined ? { open: options.open } : {}),
    ...(options.query !== undefined ? { query: options.query } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    const open = (event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Expandable search is disabled.");
      }
      change("open", true, { reason: "press", event });
    };
    const close = (event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Expandable search is disabled.");
      }
      change("open", false, { reason: "dismiss", event });
    };
    const setQuery = (next: string, event?: Event) => {
      if (context.options().disabled) {
        throw new Error("Expandable search is disabled.");
      }
      change("query", next, { reason: "input", event });
    };
    const submit = () => {
      if (context.options().disabled) {
        throw new Error("Expandable search is disabled.");
      }
      context.options().onSubmit?.(context.store.get().query);
    };
    return { open, close, setQuery, submit };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        open: state.open,
        query: state.query,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-open": state.open ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    trigger: slot({
      state: (state) => ({ open: state.open, disabled: state.disabled }),
      attrs: (state, part) => ({
        type: "button",
        "aria-expanded": String(state.open),
        "aria-controls": `${part.id}-field`,
        disabled: state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => api.open(event),
    }),
    input: slot({
      state: (state) => ({ query: state.query, disabled: state.disabled }),
      attrs: (state, part) => ({
        id: `${part.id}-field`,
        type: "search",
        disabled: state.disabled ? "" : undefined,
      }),
      on: {
        input: (event, { api }) => {
          api.setQuery((event.target as HTMLInputElement).value, event);
        },
        change: (event, { api }) => {
          api.setQuery((event.target as HTMLInputElement).value, event);
        },
        keydown: (event, { api }) => {
          const keyEvent = event as KeyboardEvent;
          if (keyEvent.key === "Escape") {
            keyEvent.preventDefault();
            api.close(event);
          } else if (keyEvent.key === "Enter") {
            api.submit();
          }
        },
      },
    }),
    close: slot({
      state: (state) => ({ disabled: state.disabled }),
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
      }),
      press: ({ api }, event) => {
        api.setQuery("", event);
        api.close(event);
      },
    }),
  }),
  agent: {
    actions: ["open", "close", "setQuery"],
  },
});

const {
  Root: SearchRoot,
  Trigger: SearchTrigger,
  Input: SearchInput,
  Close: SearchClose,
} = createParts(expandableSearchPrimitive, {
  root: "div",
  trigger: "button",
  input: "input",
  close: "button",
});

export type ExpandableSearchProps = Omit<ComponentProps<"div">, "onSubmit" | "children"> & {
  /** Controlled expanded state of the search field. */
  open?: boolean;
  /** Initial uncontrolled expanded state. Default: false */
  defaultOpen?: boolean;
  /** Controlled search query text. */
  query?: string;
  /** Initial uncontrolled search query text. Default: "" */
  defaultQuery?: string;
  /** Disables expanding, collapsing, and typing. Default: false */
  disabled?: boolean;
  /** Callback fired when the search opens or collapses. */
  onOpenChange?: (open: boolean) => void;
  /** Callback fired whenever the search query updates. */
  onQueryChange?: (query: string) => void;
  /** Callback fired when Enter is pressed inside the search input. */
  onSubmit?: (query: string) => void;
  /** Placeholder text shown inside the expanded search input. */
  placeholder?: string;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof expandableSearchMessages>;
};

/**
 * Icon button that morphs into an inline search field using transform and opacity transitions,
 * with Escape-to-collapse, focus handoff, and UI SDK agent actions.
 */
export function ExpandableSearch({
  open,
  defaultOpen,
  query,
  defaultQuery,
  disabled = false,
  onOpenChange,
  onQueryChange,
  onSubmit,
  placeholder,
  labels,
  className,
  ...props
}: ExpandableSearchProps) {
  const t = useMessages("expandable-search", expandableSearchMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <SearchRoot
      {...props}
      open={open}
      defaultOpen={open === undefined ? defaultOpen : undefined}
      query={query}
      defaultQuery={query === undefined ? defaultQuery : undefined}
      disabled={disabled}
      onOpenChange={(next) => {
        onOpenChange?.(next);
        if (next) {
          queueMicrotask(() => inputRef.current?.focus());
        } else {
          queueMicrotask(() => triggerRef.current?.focus());
        }
      }}
      onQueryChange={onQueryChange}
      onSubmit={onSubmit}
      className={cn("relative inline-flex h-9 items-center", className)}
    >
      {(state) => (
        <AnimatePresence mode="popLayout" initial={false}>
          {state.open ? (
            <motion.div
              key="expanded"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scaleX: 0.72 }}
              animate={{ opacity: 1, scaleX: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scaleX: 0.72 }}
              transition={reduced ? swap : SPRING_MORPH}
              className="flex h-9 w-56 origin-left items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-sm text-foreground shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25"
            >
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <SearchInput
                ref={inputRef}
                value={state.query}
                onChange={() => {}}
                placeholder={placeholder ?? t("placeholder")}
                aria-label={t("inputLabel")}
                className="w-full min-w-0 bg-transparent text-sm pointer-coarse:text-base text-foreground outline-none placeholder:text-muted-foreground/75 disabled:cursor-not-allowed disabled:opacity-55 [&::-webkit-search-cancel-button]:hidden"
              />
              <SearchClose
                aria-label={t("close")}
                className={cn(
                  "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                  "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                  hoverCapable && "hover:bg-surface-2 hover:text-foreground",
                  "active:scale-(--press-scale) motion-reduce:active:scale-100",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  "disabled:pointer-events-none disabled:opacity-45",
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </SearchClose>
            </motion.div>
          ) : (
            <motion.div
              key="collapsed"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
              transition={swap}
              className="inline-flex"
            >
              <SearchTrigger
                ref={triggerRef}
                aria-label={t("open")}
                className={cn(
                  "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                  CHIP,
                  "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                  hoverCapable && "hover:border-border-strong hover:bg-surface-2 hover:text-foreground",
                  "active:scale-(--press-scale) motion-reduce:active:scale-100",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "disabled:pointer-events-none disabled:opacity-45",
                )}
              >
                <Search className="size-4" aria-hidden="true" />
              </SearchTrigger>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </SearchRoot>
  );
}
