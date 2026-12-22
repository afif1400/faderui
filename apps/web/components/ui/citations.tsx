"use client";

import { definePrimitive } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { ArrowUpRight } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import {
  type ComponentProps,
  createContext,
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPopoverController, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SPRING_LAYOUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

/** Default English labels for Citations. */
export const citationsMessages = {
  groupLabel: "Answer with sources",
  sourcesLabel: "Sources",
  mark: "Source {number}: {title}",
  newTab: "(opens in a new tab)",
};

/** One source the answer cites. */
export type CitationSource = {
  /** Unique id that marks refer to. */
  id: string;
  /** Title of the page or document. */
  title: string;
  /** Where the source lives. Without it the title is not a link. */
  url?: string;
  /** Site name shown with the title. Default: the url's host */
  site?: string;
  /** Short passage the answer relies on, shown in the card. */
  quote?: string;
};

type Numbered = CitationSource & { number: number; site?: string };

const hostOf = (url?: string) => {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

const numberSources = (sources: CitationSource[]): Numbered[] =>
  sources.map((source, index) => ({ ...source, number: index + 1, site: source.site ?? hostOf(source.url) }));

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

const words = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Finds a source by id, number ("2", "[2]") or title. */
const findSource = (list: Numbered[], wanted: unknown) => {
  const raw = words(String(wanted ?? "")).replace(/^\[(\d+)\]$/, "$1");
  return (
    list.find((source) => words(source.id) === raw) ??
    list.find((source) => String(source.number) === raw) ??
    list.find((source) => words(source.title) === raw)
  );
};

type CitationsPrimitiveOptions = {
  sources: CitationSource[];
  open?: string | null;
  show?: (id: string) => boolean;
  hide?: () => boolean;
};

const citationsPrimitive = definePrimitive({
  name: "citations",
  options: {
    sources: "value",
    open: "value",
    show: "action",
    hide: "action",
  },
  // The source whose card is open; the sources themselves are its `items`.
  controlled: ["open"],
  state: (options: CitationsPrimitiveOptions) => ({ open: options.open ?? null }),
  sync: (options: CitationsPrimitiveOptions) => ({ open: options.open ?? null }),
  api: (context) => {
    const list = () => numberSources(context.options().sources ?? []);
    return {
      items: () => list().map((source) => ({ value: source.id, label: source.title })),
      /** Opens the card of a source, by id, number or title. */
      open: (source: string | number) => {
        const sources = list();
        const found = findSource(sources, source);
        if (!found) {
          throw new Error(
            `No source "${String(source)}". Its sources: ${sources.map((item) => `${item.number}. ${item.title}`).join(", ") || "none"}.`,
          );
        }
        if (context.options().show?.(found.id) !== true) {
          throw new Error(`The card for "${found.title}" did not open.`);
        }
        return true;
      },
      /** Closes the open card. Nothing open is already done. */
      close: () => {
        if (!context.store.get().open) return true;
        if (context.options().hide?.() !== true) throw new Error("The card did not close.");
        return true;
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ open: state.open }),
    }),
  }),
  agent: {
    actions: ["open", "close"],
    items: (api) => api.items(),
  },
});

type CitationsContextValue = {
  list: Numbered[];
  controller: ReturnType<typeof createPopoverController<string>>;
  open: string | null;
  hot: string | null;
  setHovered: (id: string | null) => void;
  focusMark: (id: string, event: FocusEvent<HTMLElement>) => void;
  blurMark: (event: FocusEvent<HTMLElement>) => void;
  remember: (mark: HTMLElement) => void;
  t: (key: keyof typeof citationsMessages, values?: Record<string, string | number>) => string;
};

const CitationsContext = createContext<CitationsContextValue | null>(null);

export type CitationsProps = Omit<ComponentProps<"div">, "children"> & {
  /** Sources the answer cites, numbered in this order. */
  sources: CitationSource[];
  /** The answer, with a `CitationMark` where each source is used. */
  children?: React.ReactNode;
  /** Show the numbered source list under the answer. Default: true */
  showSources?: boolean;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof citationsMessages>;
};

/**
 * An answer with numbered marks and the list of sources it cites. A mark opens a
 * small card with the title, site, a short quote and a link, on hover, focus and
 * tap. Pointing at a mark lights its source, and pointing at a source lights its
 * marks. An agent lists the sources and opens one.
 */
export function Citations({ sources, children, showSources = true, labels, className, ...props }: CitationsProps) {
  const t = useMessages("citations", citationsMessages, labels);
  const { reduced } = useMotionPresets();
  const [controller] = useState(() => createPopoverController<string>());
  const [open, setOpen] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // The mark or row the card last opened beside, so Tab can leave the card back into the text.
  const anchorRef = useRef<HTMLElement | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const group = useId();
  const list = useMemo(() => numberSources(sources), [sources]);

  const find = (selector: string, id: string) =>
    root.current?.querySelector<HTMLElement>(`[${selector}="${CSS.escape(id)}"]`) ?? null;

  const handle = usePrimitive(citationsPrimitive, {
    sources,
    open,
    show: (id) => {
      // A source cited in the text opens beside its first mark, otherwise beside its row.
      const anchor = find("data-citation-mark", id) ?? find("data-citation-source", id);
      if (!anchor) return false;
      anchorRef.current = anchor;
      void controller.open({ payload: id, anchor });
      return controller.isOpen() && controller.getPayload() === id;
    },
    hide: () => {
      controller.close();
      return !controller.isOpen();
    },
  });

  // Keyboard focus on a mark opens its card without moving focus off the mark.
  const focusMark = useCallback(
    (id: string, event: FocusEvent<HTMLElement>) => {
      const mark = event.currentTarget;
      anchorRef.current = mark;
      if (!mark.matches(":focus-visible")) return;
      // Wait a frame: focus arriving from the card closes it first, then this mark opens its own.
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        if (document.activeElement !== mark) return;
        if (controller.isOpen() && controller.getPayload() === id) return;
        void controller.open({ payload: id, anchor: mark });
      });
    },
    [controller],
  );
  const blurMark = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      const next = event.relatedTarget as Node | null;
      if (next && (content.current?.contains(next) || (next as HTMLElement).hasAttribute?.("data-citation-mark"))) return;
      if (controller.isOpen()) controller.close();
    },
    [controller],
  );

  // Tab out of the card goes on from the mark it belongs to, and Shift+Tab goes back to that mark.
  const tabOut = (event: KeyboardEvent<HTMLDivElement>) => {
    const mark = anchorRef.current;
    const card = content.current;
    if (event.key !== "Tab" || !mark?.isConnected || !card) return;
    // A source without a link has nothing to focus, so the card itself holds focus and is its own edge.
    const inside = [...card.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const edge = (event.shiftKey ? inside[0] : inside[inside.length - 1]) ?? card;
    if (document.activeElement !== edge) return;
    if (event.shiftKey) {
      event.preventDefault();
      mark.focus();
      return;
    }
    const page = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => !card.contains(el) && el.tabIndex >= 0 && el.getClientRects().length > 0,
    );
    const next = page[page.indexOf(mark) + 1];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const hot = hovered ?? open;
  const remember = useCallback((mark: HTMLElement) => {
    anchorRef.current = mark;
  }, []);
  const value: CitationsContextValue = { list, controller, open, hot, setHovered, focusMark, blurMark, remember, t };

  return (
    <CitationsContext.Provider value={value}>
      {usePart(
        handle,
        "root",
        {},
        {
          ...props,
          ref: root,
          "aria-label": props["aria-label"] ?? t("groupLabel"),
          className: cn("flex min-w-0 flex-col gap-4", className),
          children: (
            <>
              <div className="min-w-0">{children}</div>
              {showSources && list.length > 0 ? (
                <LayoutGroup id={group}>
                  <ol aria-label={t("sourcesLabel")} className="-mx-2 flex min-w-0 flex-col">
                    {list.map((source) => (
                      <SourceRow key={source.id} source={source} lit={hot === source.id} reduced={reduced} />
                    ))}
                  </ol>
                </LayoutGroup>
              ) : null}
              <Popover
                controller={controller}
                openOnHover
                delay={220}
                closeDelay={160}
                onOpenChange={(next, details) => {
                  if (details.canceled) return;
                  setOpen(next ? (controller.getPayload() ?? null) : null);
                }}
                onPayloadChange={(payload, details) => {
                  if (!details.canceled && controller.isOpen()) setOpen((payload as string | undefined) ?? null);
                }}
              >
                <PopoverContent<string>
                  ref={content}
                  onKeyDown={tabOut}
                  initialFocus="none"
                  finalFocus="none"
                  side="top"
                  className="w-72 gap-2.5 p-3.5"
                  aria-label={(() => {
                    const shown = list.find((source) => source.id === open);
                    return shown ? t("mark", { number: shown.number, title: shown.title }) : undefined;
                  })()}
                >
                  {(state) => {
                    const source = list.find((item) => item.id === state.payload);
                    return source ? <SourceCard source={source} t={t} /> : null;
                  }}
                </PopoverContent>
              </Popover>
            </>
          ),
        },
        "div",
      )}
    </CitationsContext.Provider>
  );
}

function Initial({ source, lit }: { source: Numbered; lit?: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-lit={lit ? "" : undefined}
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-[11px] font-medium tabular-nums text-muted-foreground",
        "transition-[background-color,color,border-color] duration-200 ease-[var(--ease-fader-out)]",
        "data-[lit]:border-transparent data-[lit]:bg-foreground data-[lit]:text-background",
      )}
    >
      {source.number}
    </span>
  );
}

function SourceCard({ source, t }: { source: Numbered; t: CitationsContextValue["t"] }) {
  const title = source.url ? (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group/link inline-flex items-start gap-1 rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="line-clamp-2">{source.title}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-fader-out)] group-hover/link:-translate-y-px group-hover/link:translate-x-px"
      />
      <span className="sr-only">{t("newTab")}</span>
    </a>
  ) : (
    <span className="line-clamp-2 font-medium text-foreground">{source.title}</span>
  );
  return (
    <div className="flex min-w-0 flex-col gap-2 text-sm">
      <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <Initial source={source} lit />
        {source.site ? <span className="truncate">{source.site}</span> : null}
      </div>
      {title}
      {source.quote ? (
        <blockquote className="line-clamp-4 border-l-2 border-border pl-3 text-[13px] leading-relaxed text-muted-foreground">
          {source.quote}
        </blockquote>
      ) : null}
    </div>
  );
}

function SourceRow({ source, lit, reduced }: { source: Numbered; lit: boolean; reduced: boolean }) {
  const context = useContext(CitationsContext);
  if (!context) return null;
  const { setHovered, t } = context;
  const enter = () => setHovered(source.id);
  const leave = () => setHovered(null);
  const inner = (
    <>
      {lit ? (
        <motion.span
          aria-hidden="true"
          layoutId="citation-light"
          transition={reduced ? { duration: 0 } : SPRING_LAYOUT}
          className="absolute inset-0 -z-10 rounded-xl bg-surface-2"
        />
      ) : null}
      <Initial source={source} lit={lit} />
      <span className="min-w-0 flex-1 truncate text-foreground">{source.title}</span>
      {source.site ? <span className="max-w-[40%] shrink-0 truncate text-xs text-muted-foreground">{source.site}</span> : null}
    </>
  );
  const rowClass =
    "relative isolate flex min-h-9 min-w-0 items-center gap-3 rounded-xl px-2 py-1.5 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring";
  const marks = { "data-citation-source": source.id, "data-lit": lit ? "" : undefined };
  return (
    <li className="min-w-0">
      {source.url ? (
        <a
          {...marks}
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          onPointerEnter={enter}
          onPointerLeave={leave}
          onFocus={enter}
          onBlur={leave}
          className={cn(rowClass, "cursor-pointer")}
        >
          {inner}
          <span className="sr-only">{t("newTab")}</span>
        </a>
      ) : (
        <div {...marks} onPointerEnter={enter} onPointerLeave={leave} className={rowClass}>
          {inner}
        </div>
      )}
    </li>
  );
}

export type CitationMarkProps = Omit<ComponentProps<typeof PopoverTrigger>, "children" | "controller" | "payload"> & {
  /** Id, or 1-based number, of the source this mark cites. A mark for an unknown source is not rendered. */
  source: string | number;
};

/** A numbered inline mark inside `Citations` that opens its source's card on hover, focus and tap. */
export function CitationMark({ source, className, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: CitationMarkProps) {
  const context = useContext(CitationsContext);
  if (!context) throw new Error("CitationMark must be used inside Citations.");
  const found = findSource(context.list, source);
  if (!found) return null;
  const lit = context.hot === found.id;
  const marks = { "data-citation-mark": found.id, "data-lit": lit ? "" : undefined };
  return (
    <PopoverTrigger
      {...props}
      {...marks}
      controller={context.controller}
      payload={found.id}
      aria-label={props["aria-label"] ?? context.t("mark", { number: found.number, title: found.title })}
      render={<button type="button" />}
      onPointerEnter={(event) => {
        context.remember(event.currentTarget);
        context.setHovered(found.id);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        context.setHovered(null);
        onPointerLeave?.(event);
      }}
      onFocus={(event) => {
        context.focusMark(found.id, event);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        context.blurMark(event);
        onBlur?.(event);
      }}
      className={withClasses(
        className,
        "relative mx-0.5 inline-flex h-[1.35em] min-w-[1.35em] cursor-pointer select-none items-center justify-center rounded-full border border-border bg-surface-2 px-1 align-[0.12em] text-[0.68rem] font-medium leading-none tabular-nums text-muted-foreground",
        "transition-[background-color,color,border-color,scale] duration-200 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[lit]:border-transparent data-[lit]:bg-foreground data-[lit]:text-background",
        // The gap between two marks is 4 px, so the wider target stops there.
        "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-x-1 any-pointer-coarse:before:-inset-y-2",
      )}
    >
      {found.number}
    </PopoverTrigger>
  );
}
