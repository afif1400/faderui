"use client";

import {
  visibleWaterfallRows as uiVisibleWaterfallRows,
  Waterfall as UiWaterfall,
  WaterfallAxis as UiWaterfallAxis,
  WaterfallBar as UiWaterfallBar,
  WaterfallCell as UiWaterfallCell,
  WaterfallColumnHeader as UiWaterfallColumnHeader,
  WaterfallHeaderRow as UiWaterfallHeaderRow,
  WaterfallIndicator as UiWaterfallIndicator,
  WaterfallMark as UiWaterfallMark,
  WaterfallRow as UiWaterfallRow,
  WaterfallRowHeader as UiWaterfallRowHeader,
  WaterfallTick as UiWaterfallTick,
  type WaterfallBarLabelDetails as UiWaterfallBarLabelDetails,
  type WaterfallData as UiWaterfallData,
  type WaterfallDataItem as UiWaterfallDataItem,
} from "@ui-sdk/react/waterfall";
import { ChevronRight } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

/** Single span entry inside a hierarchical `Waterfall` trace. */
export interface WaterfallDataItem {
  /** Stable unique identifier for the span row. */
  value: string;
  /** Visible span name shown in the row header. */
  label: string;
  /** Start timestamp along the timeline axis. */
  start: number;
  /** Span length in the same units as `start`. */
  duration: number;
  /** Prevents selecting or toggling this span when true. Default: false */
  disabled?: boolean;
  /** Nested child spans revealed when this branch row is expanded. */
  children?: WaterfallDataItem[];
}

/** Hierarchical trace data passed to `Waterfall`. */
export type WaterfallData = WaterfallDataItem[];

/** Flattened visible row returned by `visibleWaterfallRows`. */
export interface WaterfallVisibleRow {
  /** Underlying span data entry. */
  item: WaterfallDataItem;
  /** Zero-based nesting depth in the trace tree. */
  depth: number;
  /** Whether this span has nested child spans. */
  hasChildren: boolean;
}

/** Flatten hierarchical `WaterfallData` into visible rows for the given expanded span keys. */
export function visibleWaterfallRows(
  data: WaterfallData,
  expanded?: ReadonlySet<string> | readonly string[],
): WaterfallVisibleRow[] {
  const expandedList: readonly string[] =
    expanded === undefined
      ? []
      : Array.isArray(expanded)
        ? expanded
        : Array.from(expanded);
  return uiVisibleWaterfallRows(data as UiWaterfallData, [...expandedList]).map(
    ({ item, level }) => ({
      item,
      depth: level - 1,
      hasChildren: Boolean(item.children?.length),
    }),
  );
}

/** Default English accessible labels for `Waterfall` treegrid and span bars. */
export const waterfallMessages = {
  waterfallLabel: "Timeline waterfall",
  barLabel: "Starts at {start}, lasts {duration}",
};

export type WaterfallColumns = 2 | 3;

const COLUMN_TEMPLATES: Record<WaterfallColumns, string> = {
  // The names take a share of a narrow grid, never all of it: the bars are the point.
  2: "min(13rem, 45%) minmax(0, 1fr)",
  3: "min(12rem, 42%) 5.25rem minmax(0, 1fr)",
};

export type WaterfallProps = Omit<
  ComponentProps<typeof UiWaterfall>,
  "controller" | "debug" | "items"
> & {
  /** The spans, each with a `value`, a `label`, a `start`, a `duration` and the spans it started as `children`. */
  items: WaterfallData;
  /** Number of grid columns aligned across header and span rows (2 for Span + Timeline, 3 to include a metric cell). Rows made from `items` alone leave the metric column empty, so compose the rows with `WaterfallCell` to fill it. Default: 2 */
  columns?: WaterfallColumns;
  /** Play subtle tactile audio when selecting or expanding spans. Default: false */
  sound?: boolean;
  /** Localized accessible label overrides for the waterfall region and bar readouts. */
  labels?: Partial<typeof waterfallMessages>;
};

function flattenWaterfallItems(items: readonly WaterfallDataItem[]): WaterfallDataItem[] {
  const result: WaterfallDataItem[] = [];
  for (const item of items) {
    result.push(item);
    if (item.children?.length) {
      result.push(...flattenWaterfallItems(item.children));
    }
  }
  return result;
}

const NO_DISABLED: ReadonlySet<string> = new Set();
const WaterfallDisabledContext = createContext<ReadonlySet<string>>(NO_DISABLED);

/**
 * Nested timeline waterfall isolating UI SDK's experimental waterfall primitive behind stable Fader UI props.
 * Renders a keyboard-navigable WAI-ARIA treegrid aligning span metadata columns with shared time-axis bars.
 */
export function Waterfall({
  items,
  columns = 2,
  sound = false,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  getBarLabel,
  onValueChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  style,
  className,
  children,
  ...props
}: WaterfallProps) {
  const t = useMessages("waterfall", waterfallMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound, volume: 0.7 });
  const playClick = useSound(clickSound, { enabled: sound, volume: 0.65 });

  const resolvedBarLabel = useCallback(
    (item: UiWaterfallDataItem, details: UiWaterfallBarLabelDetails) => {
      if (getBarLabel) return getBarLabel(item, details);
      return t("barLabel", { start: details.start, duration: details.duration });
    },
    [getBarLabel, t],
  );

  // UI SDK has no disabled spans, so changes that would select or toggle one are canceled here.
  const disabledSpans = useMemo(
    () =>
      new Set(
        flattenWaterfallItems(items).flatMap((item) => (item.disabled ? [item.value] : [])),
      ),
    [items],
  );
  const uncontrolledExpanded = useRef<readonly string[]>(defaultExpanded ?? []);
  const togglesDisabledSpan = (next: readonly string[]) => {
    const current = expanded ?? uncontrolledExpanded.current;
    return [...disabledSpans].some((value) => current.includes(value) !== next.includes(value));
  };

  const gridVar = {
    "--waterfall-columns": COLUMN_TEMPLATES[columns],
  } as CSSProperties;

  return (
    <WaterfallDisabledContext.Provider value={disabledSpans}>
      <UiWaterfall
        {...props}
        items={items}
        expanded={expanded}
        defaultExpanded={defaultExpanded}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : t("waterfallLabel"))}
        aria-labelledby={ariaLabelledBy}
        getBarLabel={resolvedBarLabel}
        onValueChange={(next, details) => {
          if (next !== null && disabledSpans.has(next)) {
            details.cancel();
            return;
          }
          onValueChange?.(next, details);
          if (details.canceled) return;
          if (sound) playTick();
        }}
        onExpandedChange={(next, details) => {
          if (togglesDisabledSpan(next)) {
            details.cancel();
            return;
          }
          onExpandedChange?.(next, details);
          if (details.canceled) return;
          uncontrolledExpanded.current = next;
          if (sound) playClick();
        }}
        style={
          typeof style === "function"
            ? (state) => ({ ...gridVar, ...style(state) })
            : { ...gridVar, ...style }
        }
        className={withClasses(
          className,
          "relative flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card text-sm text-foreground shadow-xs",
        )}
      >
        {children ??
          flattenWaterfallItems(items).map((item) => (
            <WaterfallRow key={item.value} value={item.value}>
              <WaterfallRowHeader>
                {item.children?.length ? <WaterfallIndicator /> : null}
                <span className="truncate">{item.label}</span>
              </WaterfallRowHeader>
              {/* These rows have no metric cell, so place the bar in the timeline column by hand. */}
              <WaterfallBar className={columns === 3 ? "col-start-3" : undefined} />
            </WaterfallRow>
          ))}
      </UiWaterfall>
    </WaterfallDisabledContext.Provider>
  );
}

export type WaterfallHeaderRowProps = ComponentProps<typeof UiWaterfallHeaderRow>;

/** Header row aligning column headings and the time axis above `WaterfallRow` entries. */
export function WaterfallHeaderRow({ className, ...props }: WaterfallHeaderRowProps) {
  return (
    <UiWaterfallHeaderRow
      {...props}
      className={withClasses(
        className,
        "grid items-center border-b border-border bg-surface-2/80 text-xs font-medium text-muted-foreground",
        "[grid-template-columns:var(--waterfall-columns)]",
      )}
    />
  );
}

export type WaterfallColumnHeaderProps = ComponentProps<typeof UiWaterfallColumnHeader>;

/** Individual column header cell inside `WaterfallHeaderRow`. */
export function WaterfallColumnHeader({ className, ...props }: WaterfallColumnHeaderProps) {
  return (
    <UiWaterfallColumnHeader
      {...props}
      className={withClasses(className, "relative flex h-10 min-w-0 items-center px-3")}
    />
  );
}

export type WaterfallAxisProps = ComponentProps<typeof UiWaterfallAxis>;

/** Room one tick label needs, in pixels, so it does not run into the next one. */
const TICK_ROOM = 48;

/**
 * Time-axis ruler rendering evenly spaced round-number `WaterfallTick` labels.
 * Shows up to `maxTicks` of them, and fewer on an axis too narrow to keep them apart.
 */
export function WaterfallAxis({ maxTicks = 6, className, children, ref, ...props }: WaterfallAxisProps) {
  const root = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(Number.POSITIVE_INFINITY);
  useEffect(() => {
    const axis = root.current;
    if (!axis || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFits(Math.max(2, Math.floor(entry.contentRect.width / TICK_ROOM)));
    });
    observer.observe(axis);
    return () => observer.disconnect();
  }, []);

  return (
    <UiWaterfallAxis
      {...props}
      ref={mergeRefs(ref, root)}
      maxTicks={Math.min(maxTicks, fits)}
      className={withClasses(className, "relative flex h-full w-full items-end overflow-hidden")}
    >
      {children ??
        (({ ticks }) =>
          ticks.map((tick) => (
            <WaterfallTick key={tick.time} time={tick.time}>
              {tick.label}
            </WaterfallTick>
          )))}
    </UiWaterfallAxis>
  );
}

export type WaterfallTickProps = ComponentProps<typeof UiWaterfallTick>;

/** Single timestamp tick positioned along `WaterfallAxis` via `--waterfall-tick`. */
export function WaterfallTick({ className, ...props }: WaterfallTickProps) {
  return (
    <UiWaterfallTick
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute bottom-1 whitespace-nowrap border-l border-border pl-1.5 text-[11px] leading-none tabular-nums text-muted-foreground",
        "[inset-inline-start:var(--waterfall-tick,0%)]",
      )}
    />
  );
}

export type WaterfallMarkProps = ComponentProps<typeof UiWaterfallMark>;

/** Vertical milestone marker placed on the timeline header via `--waterfall-mark`. */
export function WaterfallMark({ className, ...props }: WaterfallMarkProps) {
  return (
    <UiWaterfallMark
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute inset-y-0 z-10 flex items-start whitespace-nowrap border-l border-dashed border-fader-accent pt-1 pl-1 text-[10px] font-semibold leading-none text-fader-accent data-[outside]:hidden",
        "[inset-inline-start:var(--waterfall-mark,0%)]",
      )}
    />
  );
}

export type WaterfallRowProps = ComponentProps<typeof UiWaterfallRow>;

/** Single span row inside `Waterfall` exposing `--waterfall-level`, `--waterfall-start`, and `--waterfall-size`. */
export function WaterfallRow({ className, ...props }: WaterfallRowProps) {
  const disabled = useContext(WaterfallDisabledContext).has(props.value);

  return (
    <UiWaterfallRow
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      {...props}
      className={withClasses(
        className,
        "group/wf-row grid min-h-9 items-center border-b border-border/60 last:border-b-0",
        "[grid-template-columns:var(--waterfall-columns)]",
        "transition-colors duration-150 ease-[var(--ease-fader-out)] hover:bg-surface-2/70 data-[selected]:bg-fader-accent/10",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        "motion-reduce:transition-none",
        disabled &&
          "cursor-not-allowed opacity-50 hover:bg-transparent [&_[data-slot=waterfall-indicator]]:cursor-not-allowed",
      )}
    />
  );
}

export type WaterfallRowHeaderProps = ComponentProps<typeof UiWaterfallRowHeader>;

/** Indented span name cell inside `WaterfallRow` holding optional `WaterfallIndicator`. */
export function WaterfallRowHeader({ className, ...props }: WaterfallRowHeaderProps) {
  return (
    <UiWaterfallRowHeader
      {...props}
      className={withClasses(
        className,
        "flex min-w-0 items-center gap-1.5 truncate px-3 py-1.5 font-medium text-foreground",
        "[padding-inline-start:calc(0.75rem+(var(--waterfall-level,1)-1)*0.875rem)]",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      )}
    />
  );
}

export type WaterfallIndicatorProps = ComponentProps<typeof UiWaterfallIndicator>;

/** Expand/collapse disclosure chevron for branch spans with nested children. */
export function WaterfallIndicator({ className, children, ...props }: WaterfallIndicatorProps) {
  return (
    <UiWaterfallIndicator
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground",
        "transition-[rotate,color] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)]",
        "hover:text-foreground data-[expanded]:rotate-90 motion-reduce:transition-none",
      )}
    >
      {children ?? <ChevronRight aria-hidden="true" className="size-3.5" />}
    </UiWaterfallIndicator>
  );
}

export type WaterfallCellProps = ComponentProps<typeof UiWaterfallCell>;

/** Supplemental metadata column cell inside `WaterfallRow` such as duration or transfer size. */
export function WaterfallCell({ className, ...props }: WaterfallCellProps) {
  return (
    <UiWaterfallCell
      {...props}
      className={withClasses(
        className,
        "flex min-w-0 items-center truncate px-3 py-1.5 text-xs tabular-nums text-muted-foreground",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      )}
    />
  );
}

export type WaterfallBarTone = "accent" | "sky" | "success" | "warning";

const BAR_TONE_CLASSES: Record<WaterfallBarTone, string> = {
  accent: "bg-fader-accent",
  sky: "bg-sky",
  success: "bg-success",
  warning: "bg-warning",
};

export type WaterfallBarProps = ComponentProps<typeof UiWaterfallBar> & {
  /** Color token used for the span's timeline bar. Default: "accent" */
  tone?: WaterfallBarTone;
};

/** Timeline gridcell rendering a span's duration bar positioned by `--waterfall-start` and `--waterfall-size`. */
export function WaterfallBar({
  tone = "accent",
  className,
  children,
  ...props
}: WaterfallBarProps) {
  return (
    <UiWaterfallBar
      {...props}
      className={withClasses(
        className,
        "relative flex h-9 min-w-0 items-center px-3",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      )}
    >
      {children !== undefined ? (
        children
      ) : (
        <span className="relative block h-3 w-full rounded-full bg-surface-3/60" aria-hidden="true">
          <span
            className={cn(
              "absolute inset-y-0 rounded-full shadow-xs",
              "transition-[opacity,background-color] duration-150 ease-[var(--ease-fader-out)] motion-reduce:transition-none",
              "group-data-[selected]/wf-row:ring-2 group-data-[selected]/wf-row:ring-ring/50",
              BAR_TONE_CLASSES[tone],
            )}
            style={{
              insetInlineStart: "var(--waterfall-start, 0%)",
              width: "max(4px, var(--waterfall-size, 0%))",
            }}
          />
        </span>
      )}
    </UiWaterfallBar>
  );
}
