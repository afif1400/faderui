"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Columns3,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { snapSound } from "@/lib/sounds/snap";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `DataTable`. */
export const dataTableMessages = {
  tableLabel: "Data table",
  searchLabel: "Filter rows",
  searchPlaceholder: "Filter rows…",
  clearFilter: "Clear filter",
  columnsButton: "Columns",
  columnsPanelLabel: "Toggle visible columns",
  columnsHeading: "Visible columns",
  selectAll: "Select all visible rows",
  selectRow: "Select row",
  sortBy: "Sort by",
  sortedAscending: "sorted ascending",
  sortedDescending: "sorted descending",
  notSorted: "not sorted",
  selectedCount: "selected",
  clearSelection: "Clear",
  showingRows: "rows",
  emptyTitle: "No matching rows",
  emptyDescription: "Try adjusting your filter query.",
  resetFilter: "Reset filter",
  scrollHint: "Scroll horizontally to view more columns",
};

/** Sort direction applied to an active column in `DataTable`. */
export type DataTableSortDirection = "asc" | "desc";

/** Active sort specification for `DataTable`. */
export type DataTableSort = {
  /** Column identifier currently being sorted. */
  column: string;
  /** Direction of the active sort order. */
  direction: DataTableSortDirection;
};

/** Column alignment option for `DataTable` headers and cells. */
export type DataTableAlign = "left" | "center" | "right";

/** Column definition describing header, cell rendering, sorting, and visibility behavior. */
export type DataTableColumn<TData> = {
  /** Stable unique identifier for the column. */
  id: string;
  /** Visible column header label. */
  header: string;
  /** Optional cell renderer; defaults to reading `row[id]` as text. */
  cell?: (row: TData) => ReactNode;
  /** Optional accessor returning a primitive sort/filter value for the column. Rows where it is `null` or `undefined` sort last in both directions. */
  accessor?: (row: TData) => string | number | boolean | null | undefined;
  /** Allow sorting by clicking the header or invoking `sort`. Default: true */
  sortable?: boolean;
  /** Allow toggling this column in the Columns popover. Default: true */
  hideable?: boolean;
  /** Horizontal alignment for the column header and cells. Default: "left" */
  align?: DataTableAlign;
  /** Optional width or min-width utility classes applied to header and body cells. */
  className?: string;
};

type DataTablePrimitiveOptions = {
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  filter?: string;
  defaultFilter?: string;
  onFilterChange?: (filter: string) => void;
  selectedRows?: string[];
  defaultSelectedRows?: string[];
  onSelectedRowsChange?: (selectedRows: string[]) => void;
  hiddenColumns?: string[];
  defaultHiddenColumns?: string[];
  onHiddenColumnsChange?: (hiddenColumns: string[]) => void;
  columnIds: string[];
  sortableColumnIds: string[];
  hideableColumnIds: string[];
  rowIds: string[];
  visibleRowIds: string[];
  selectable: boolean;
  disabled: boolean;
};

type DataTablePrimitiveState = {
  sort: DataTableSort | null;
  filter: string;
  selectedRows: string[];
  hiddenColumns: string[];
  disabled: boolean;
};

const dataTablePrimitive = definePrimitive({
  name: "data-table",
  options: {
    sort: "value",
    defaultSort: "value",
    onSortChange: "callback",
    filter: "string",
    defaultFilter: "string",
    onFilterChange: "callback",
    selectedRows: "value",
    defaultSelectedRows: "value",
    onSelectedRowsChange: "callback",
    hiddenColumns: "value",
    defaultHiddenColumns: "value",
    onHiddenColumnsChange: "callback",
    columnIds: "value",
    sortableColumnIds: "value",
    hideableColumnIds: "value",
    rowIds: "value",
    visibleRowIds: "value",
    selectable: "boolean",
    disabled: "boolean",
  },
  controlled: ["sort", "filter", "selectedRows", "hiddenColumns", "disabled"],
  state: (options: DataTablePrimitiveOptions): DataTablePrimitiveState => ({
    sort: options.sort !== undefined ? options.sort : (options.defaultSort ?? null),
    filter: options.filter ?? options.defaultFilter ?? "",
    selectedRows: options.selectedRows ?? options.defaultSelectedRows ?? [],
    hiddenColumns: options.hiddenColumns ?? options.defaultHiddenColumns ?? [],
    disabled: Boolean(options.disabled),
  }),
  sync: (options: DataTablePrimitiveOptions) => ({
    ...(options.sort !== undefined ? { sort: options.sort } : {}),
    ...(options.filter !== undefined ? { filter: options.filter } : {}),
    ...(options.selectedRows !== undefined ? { selectedRows: options.selectedRows } : {}),
    ...(options.hiddenColumns !== undefined ? { hiddenColumns: options.hiddenColumns } : {}),
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    const applySort = (next: DataTableSort | null) => {
      const { sort: controlled, onSortChange } = context.options();
      if (controlled === undefined) {
        context.store.set({ sort: next });
      }
      onSortChange?.(next);
    };

    const applyFilter = (next: string) => {
      const { filter: controlled, onFilterChange } = context.options();
      if (controlled === undefined) {
        context.store.set({ filter: next });
      }
      onFilterChange?.(next);
    };

    const applySelected = (next: string[]) => {
      const { selectedRows: controlled, onSelectedRowsChange } = context.options();
      if (controlled === undefined) {
        context.store.set({ selectedRows: next });
      }
      onSelectedRowsChange?.(next);
    };

    const applyHidden = (next: string[]) => {
      const { hiddenColumns: controlled, onHiddenColumnsChange } = context.options();
      if (controlled === undefined) {
        context.store.set({ hiddenColumns: next });
      }
      onHiddenColumnsChange?.(next);
    };

    const sort = (column: string | null, direction?: DataTableSortDirection | null) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Data table is disabled.");
      }
      if (column === null || column === "") {
        applySort(null);
        return;
      }
      if (!opts.columnIds.includes(column)) {
        throw new Error(
          `Unknown column "${column}". Available columns: ${opts.columnIds.join(", ")}.`,
        );
      }
      if (!opts.sortableColumnIds.includes(column)) {
        throw new Error(`Column "${column}" is not sortable.`);
      }
      if (direction === null) {
        applySort(null);
        return;
      }
      if (direction !== undefined && direction !== "asc" && direction !== "desc") {
        throw new Error(`Invalid sort direction "${String(direction)}". Use "asc", "desc", or null.`);
      }
      const current = opts.sort !== undefined ? opts.sort : context.store.get().sort;
      let next: DataTableSort | null;
      if (direction) {
        next = { column, direction };
      } else if (!current || current.column !== column) {
        next = { column, direction: "asc" };
      } else if (current.direction === "asc") {
        next = { column, direction: "desc" };
      } else {
        next = null;
      }
      applySort(next);
    };

    const filter = (query: string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Data table is disabled.");
      }
      applyFilter(String(query ?? ""));
    };

    const selectRow = (rowId: string, selected?: boolean) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Data table is disabled.");
      }
      if (!opts.selectable) {
        throw new Error("Row selection is disabled on this data table.");
      }
      if (!opts.rowIds.includes(rowId)) {
        throw new Error(`Unknown row "${rowId}". Available rows: ${opts.rowIds.join(", ")}.`);
      }
      const current = opts.selectedRows ?? context.store.get().selectedRows;
      const isSelected = current.includes(rowId);
      const shouldSelect = selected === undefined ? !isSelected : Boolean(selected);
      if (shouldSelect === isSelected) return;
      const next = shouldSelect
        ? [...current, rowId]
        : current.filter((id) => id !== rowId);
      applySelected(next);
    };

    const selectAll = (selected?: boolean) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Data table is disabled.");
      }
      if (!opts.selectable) {
        throw new Error("Row selection is disabled on this data table.");
      }
      const current = opts.selectedRows ?? context.store.get().selectedRows;
      // Same scope as the header checkbox: only rows that pass the current filter.
      const visible = opts.visibleRowIds;
      const allSelected = visible.length > 0 && visible.every((id) => current.includes(id));
      const shouldSelect = selected === undefined ? !allSelected : Boolean(selected);
      if (shouldSelect) {
        const merged = Array.from(new Set([...current, ...visible]));
        applySelected(merged);
      } else {
        const visibleSet = new Set(visible);
        applySelected(current.filter((id) => !visibleSet.has(id)));
      }
    };

    const clearSelection = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Data table is disabled.");
      }
      applySelected([]);
    };

    const toggleColumn = (columnId: string, visible?: boolean) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Data table is disabled.");
      }
      if (!opts.columnIds.includes(columnId)) {
        throw new Error(
          `Unknown column "${columnId}". Available columns: ${opts.columnIds.join(", ")}.`,
        );
      }
      if (!opts.hideableColumnIds.includes(columnId)) {
        throw new Error(`Column "${columnId}" cannot be hidden.`);
      }
      const currentHidden = opts.hiddenColumns ?? context.store.get().hiddenColumns;
      const isCurrentlyVisible = !currentHidden.includes(columnId);
      const nextVisible = visible === undefined ? !isCurrentlyVisible : Boolean(visible);
      if (nextVisible === isCurrentlyVisible) return;
      if (!nextVisible) {
        const visibleCount = opts.columnIds.filter((id) => !currentHidden.includes(id)).length;
        if (visibleCount <= 1) {
          throw new Error("At least one column must remain visible.");
        }
        applyHidden([...currentHidden, columnId]);
      } else {
        applyHidden(currentHidden.filter((id) => id !== columnId));
      }
    };

    return {
      sort,
      filter,
      selectRow,
      selectAll,
      clearSelection,
      toggleColumn,
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        sort: state.sort,
        filter: state.filter,
        selectedRows: state.selectedRows,
        hiddenColumns: state.hiddenColumns,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-slot": "data-table",
        "data-disabled": state.disabled ? "" : undefined,
        "data-filtered": state.filter.trim().length > 0 ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["sort", "filter", "selectRow", "selectAll", "clearSelection", "toggleColumn"],
  },
});

const { Root: DataTableRoot } = createParts(dataTablePrimitive, {
  root: "div",
});

export type DataTableProps<TData> = Omit<ComponentProps<"div">, "children"> & {
  /** Column definitions describing headers, cell rendering, sorting, and visibility. */
  columns: DataTableColumn<TData>[];
  /** Dataset rows displayed in the table. */
  data: TData[];
  /** Returns a stable unique row identifier for selection and keyboard focus. */
  getRowId: (row: TData, index: number) => string;
  /** Optional accessible row label used for row selection checkboxes. */
  getRowLabel?: (row: TData, index: number) => string;
  /** Enable row selection checkboxes and Space-bar toggling. Default: true */
  selectable?: boolean;
  /** Show the built-in search filter input in the toolbar. Default: true */
  filterable?: boolean;
  /** Show the column visibility toggle popover in the toolbar. Default: true */
  columnToggle?: boolean;
  /** Controlled active sort column and direction. */
  sort?: DataTableSort | null;
  /** Initial uncontrolled sort specification. Default: null */
  defaultSort?: DataTableSort | null;
  /** Callback fired whenever the active sort column or direction changes. */
  onSortChange?: (sort: DataTableSort | null) => void;
  /** Controlled search filter query. */
  filter?: string;
  /** Initial uncontrolled filter query. Default: "" */
  defaultFilter?: string;
  /** Callback fired whenever the search filter changes. */
  onFilterChange?: (filter: string) => void;
  /** Controlled list of selected row IDs. */
  selectedRows?: string[];
  /** Initial uncontrolled list of selected row IDs. Default: [] */
  defaultSelectedRows?: string[];
  /** Callback fired whenever row selection changes. */
  onSelectedRowsChange?: (selectedRows: string[]) => void;
  /** Controlled list of hidden column IDs. */
  hiddenColumns?: string[];
  /** Initial uncontrolled list of hidden column IDs. Default: [] */
  defaultHiddenColumns?: string[];
  /** Callback fired whenever hidden column IDs change. */
  onHiddenColumnsChange?: (hiddenColumns: string[]) => void;
  /** Custom predicate for filtering rows; defaults to matching all column accessors. `query` arrives trimmed and in lower case, and the predicate does not run while it is empty. */
  filterFn?: (row: TData, query: string) => boolean;
  /** Optional content rendered on the trailing edge of the toolbar. */
  toolbarEnd?: ReactNode;
  /** Optional custom empty state rendered when no rows match the active filter. */
  emptyState?: ReactNode;
  /** Optional accessible caption describing the table contents. */
  caption?: string;
  /** Disable sorting, filtering, selection, and column toggles. Default: false */
  disabled?: boolean;
  /** Play subtle tactile Web Audio feedback on sort, column toggles, clear buttons, and selection by pointer or keyboard. Selection by an agent is silent. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof dataTableMessages>;
};

function readCellValue<TData>(row: TData, column: DataTableColumn<TData>): string | number | boolean | null | undefined {
  if (column.accessor) return column.accessor(row);
  if (row && typeof row === "object" && column.id in row) {
    const raw = (row as Record<string, unknown>)[column.id];
    if (
      typeof raw === "string" ||
      typeof raw === "number" ||
      typeof raw === "boolean" ||
      raw === null ||
      raw === undefined
    ) {
      return raw;
    }
  }
  return "";
}

function compareValues(
  a: string | number | boolean | null | undefined,
  b: string | number | boolean | null | undefined,
  direction: DataTableSortDirection,
): number {
  const aEmpty = a === null || a === undefined;
  const bEmpty = b === null || b === undefined;
  // Empty values stay last in both directions.
  if (aEmpty || bEmpty) return Number(aEmpty) - Number(bEmpty);
  const dir = direction === "asc" ? 1 : -1;
  if (a === b) return 0;
  if (typeof a === "number" && typeof b === "number") return (a - b) * dir;
  if (typeof a === "boolean" && typeof b === "boolean") return (Number(a) - Number(b)) * dir;
  return (
    String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" }) * dir
  );
}

function alignClass(align: DataTableAlign | undefined): string {
  if (align === "right") return "text-right";
  if (align === "center") return "text-center";
  return "text-left";
}

function headerJustifyClass(align: DataTableAlign | undefined): string {
  if (align === "right") return "justify-end";
  if (align === "center") return "justify-center";
  return "justify-start";
}

/**
 * Sortable, filterable, row-selectable data table with a column visibility popover,
 * roving row keyboard focus, opt-in Web Audio feedback, and UI SDK agent actions
 * (`sort`, `filter`, `selectRow`, `selectAll`, `clearSelection`, `toggleColumn`).
 */
export function DataTable<TData>({
  columns,
  data,
  getRowId,
  getRowLabel,
  selectable = true,
  filterable = true,
  columnToggle = true,
  sort,
  defaultSort = null,
  onSortChange,
  filter,
  defaultFilter = "",
  onFilterChange,
  selectedRows,
  defaultSelectedRows = [],
  onSelectedRowsChange,
  hiddenColumns,
  defaultHiddenColumns = [],
  onHiddenColumnsChange,
  filterFn,
  toolbarEnd,
  emptyState,
  caption,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: DataTableProps<TData>) {
  const t = useMessages("data-table", dataTableMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const playTick = useSound(tickSound, { enabled: sound });
  const playSnap = useSound(snapSound, { enabled: sound });
  const playClick = useSound(clickSound, { enabled: sound });

  const [internalSort, setInternalSort] = useState<DataTableSort | null>(defaultSort);
  const [internalFilter, setInternalFilter] = useState<string>(defaultFilter);
  const [internalSelected, setInternalSelected] = useState<string[]>(defaultSelectedRows);
  const [internalHidden, setInternalHidden] = useState<string[]>(defaultHiddenColumns);

  const activeSort = sort !== undefined ? sort : internalSort;
  const activeFilter = filter !== undefined ? filter : internalFilter;
  const activeSelected = selectedRows !== undefined ? selectedRows : internalSelected;
  const activeHidden = hiddenColumns !== undefined ? hiddenColumns : internalHidden;

  const [focusedRowIndex, setFocusedRowIndex] = useState(0);
  const rowRefs = useRef<Array<HTMLTableRowElement | null>>([]);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [scrollEdge, setScrollEdge] = useState({ left: false, right: false });

  const updateScrollEdge = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft > 2;
    const right = maxScroll - el.scrollLeft > 2;
    setScrollEdge((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateScrollEdge();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateScrollEdge);
    observer.observe(el);
    const table = el.querySelector("table");
    if (table) observer.observe(table);
    return () => observer.disconnect();
  }, [updateScrollEdge]);

  const indexedRows = useMemo(
    () =>
      data.map((row, index) => ({
        id: getRowId(row, index),
        label: getRowLabel ? getRowLabel(row, index) : getRowId(row, index),
        row,
        index,
      })),
    [data, getRowId, getRowLabel],
  );

  const allRowIds = useMemo(() => indexedRows.map((entry) => entry.id), [indexedRows]);
  const columnIds = useMemo(() => columns.map((col) => col.id), [columns]);
  const sortableColumnIds = useMemo(
    () => columns.filter((col) => col.sortable !== false).map((col) => col.id),
    [columns],
  );
  const hideableColumnIds = useMemo(
    () => columns.filter((col) => col.hideable !== false).map((col) => col.id),
    [columns],
  );

  const visibleColumns = useMemo(() => {
    const hiddenSet = new Set(activeHidden);
    const filtered = columns.filter((col) => !hiddenSet.has(col.id));
    return filtered.length > 0 ? filtered : columns.slice(0, 1);
  }, [columns, activeHidden]);

  const filteredAndSortedRows = useMemo(() => {
    const query = activeFilter.trim().toLowerCase();
    const matched = query
      ? indexedRows.filter((entry) => {
          if (filterFn) return filterFn(entry.row, query);
          return columns.some((col) => {
            const val = readCellValue(entry.row, col);
            return val !== null && val !== undefined && String(val).toLowerCase().includes(query);
          });
        })
      : indexedRows;

    if (!activeSort) return matched;
    const sortCol = columns.find((col) => col.id === activeSort.column);
    if (!sortCol) return matched;

    return [...matched].sort(
      (a, b) =>
        compareValues(
          readCellValue(a.row, sortCol),
          readCellValue(b.row, sortCol),
          activeSort.direction,
        ) || a.index - b.index,
    );
  }, [indexedRows, activeFilter, filterFn, columns, activeSort]);

  const visibleRowIds = useMemo(
    () => filteredAndSortedRows.map((entry) => entry.id),
    [filteredAndSortedRows],
  );

  const selectedSet = useMemo(() => new Set(activeSelected), [activeSelected]);
  const selectedVisibleCount = useMemo(
    () => visibleRowIds.filter((id) => selectedSet.has(id)).length,
    [visibleRowIds, selectedSet],
  );
  const allVisibleSelected =
    visibleRowIds.length > 0 && selectedVisibleCount === visibleRowIds.length;
  const someVisibleSelected =
    selectedVisibleCount > 0 && selectedVisibleCount < visibleRowIds.length;

  const commitSort = (next: DataTableSort | null) => {
    if (sort === undefined) setInternalSort(next);
    onSortChange?.(next);
    if (sound) playTick({ pitch: next?.direction === "desc" ? 0.92 : 1.06 });
  };

  const commitFilter = (next: string) => {
    if (filter === undefined) setInternalFilter(next);
    onFilterChange?.(next);
  };

  const commitSelected = (next: string[]) => {
    if (selectedRows === undefined) setInternalSelected(next);
    onSelectedRowsChange?.(next);
  };

  const commitHidden = (next: string[]) => {
    if (hiddenColumns === undefined) setInternalHidden(next);
    onHiddenColumnsChange?.(next);
    if (sound) playTick({ pitch: 1.0 });
  };

  const handleHeaderSort = (col: DataTableColumn<TData>) => {
    if (disabled || col.sortable === false) return;
    if (!activeSort || activeSort.column !== col.id) {
      commitSort({ column: col.id, direction: "asc" });
    } else if (activeSort.direction === "asc") {
      commitSort({ column: col.id, direction: "desc" });
    } else {
      commitSort(null);
    }
  };

  const handleToggleRow = (rowId: string, nextChecked: boolean) => {
    if (disabled || !selectable) return;
    const next = nextChecked
      ? Array.from(new Set([...activeSelected, rowId]))
      : activeSelected.filter((id) => id !== rowId);
    commitSelected(next);
    if (sound) playSnap({ pitch: nextChecked ? 1.08 : 0.88 });
  };

  const handleToggleAllVisible = (nextChecked: boolean) => {
    if (disabled || !selectable) return;
    if (nextChecked) {
      commitSelected(Array.from(new Set([...activeSelected, ...visibleRowIds])));
    } else {
      const visibleSet = new Set(visibleRowIds);
      commitSelected(activeSelected.filter((id) => !visibleSet.has(id)));
    }
    if (sound) playSnap({ pitch: nextChecked ? 1.12 : 0.86 });
  };

  const handleToggleColumn = (columnId: string) => {
    if (disabled) return;
    const isHidden = activeHidden.includes(columnId);
    if (isHidden) {
      commitHidden(activeHidden.filter((id) => id !== columnId));
      return;
    }
    if (visibleColumns.length <= 1) return;
    commitHidden([...activeHidden, columnId]);
  };

  const handleRowKeyDown = (
    event: ReactKeyboardEvent<HTMLTableRowElement>,
    rowIndex: number,
    rowId: string,
  ) => {
    if (event.target !== event.currentTarget) return;
    const count = filteredAndSortedRows.length;
    if (count === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = Math.min(count - 1, rowIndex + 1);
      setFocusedRowIndex(next);
      rowRefs.current[next]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.max(0, rowIndex - 1);
      setFocusedRowIndex(next);
      rowRefs.current[next]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusedRowIndex(0);
      rowRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const last = count - 1;
      setFocusedRowIndex(last);
      rowRefs.current[last]?.focus();
    } else if (event.key === " " && selectable && !disabled) {
      event.preventDefault();
      handleToggleRow(rowId, !selectedSet.has(rowId));
    }
  };

  const resolvedTableLabel = ariaLabel ?? caption ?? t("tableLabel");
  const showToolbar = filterable || columnToggle || Boolean(toolbarEnd);

  return (
    <DataTableRoot
      {...props}
      role="group"
      aria-label={resolvedTableLabel}
      sort={activeSort}
      filter={activeFilter}
      selectedRows={activeSelected}
      hiddenColumns={activeHidden}
      columnIds={columnIds}
      sortableColumnIds={sortableColumnIds}
      hideableColumnIds={hideableColumnIds}
      rowIds={allRowIds}
      visibleRowIds={visibleRowIds}
      selectable={selectable}
      disabled={disabled}
      onSortChange={commitSort}
      onFilterChange={commitFilter}
      onSelectedRowsChange={commitSelected}
      onHiddenColumnsChange={commitHidden}
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-xs",
        "data-[disabled]:opacity-60",
        className,
      )}
    >
      {showToolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/35 px-3 py-2.5 sm:px-3.5">
          {filterable ? (
            <div className="relative min-w-0 flex-1 sm:max-w-xs">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                disabled={disabled}
                value={activeFilter}
                onChange={(event) => commitFilter(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && activeFilter) {
                    event.preventDefault();
                    commitFilter("");
                    if (sound) playClick({ pitch: 0.9 });
                  }
                }}
                aria-label={t("searchLabel")}
                placeholder={t("searchPlaceholder")}
                className={cn(
                  "h-9 w-full rounded-full border border-border bg-card pr-8 pl-9 text-sm pointer-coarse:text-base text-foreground placeholder:text-ink-3 outline-none",
                  "transition-[border-color,box-shadow] duration-150 ease-[var(--ease-fader-out)]",
                  "focus:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
              />
              {activeFilter ? (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={t("clearFilter")}
                  onClick={() => {
                    commitFilter("");
                    if (sound) playClick({ pitch: 0.9 });
                  }}
                  className="absolute top-1/2 right-1.5 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="flex shrink-0 items-center gap-2">
            {toolbarEnd}

            {columnToggle && hideableColumnIds.length > 0 ? (
              <Popover>
                <PopoverTrigger
                  disabled={disabled}
                  className="h-9 px-3.5 text-xs font-medium sm:px-4"
                >
                  <Columns3 className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>{t("columnsButton")}</span>
                  <span className="hidden font-mono text-[11px] text-ink-3 tabular-nums sm:inline">
                    {visibleColumns.length}/{columns.length}
                  </span>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  sideOffset={6}
                  aria-label={t("columnsPanelLabel")}
                  className="w-56 gap-1.5 p-2"
                >
                  <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
                    {t("columnsHeading")}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {columns
                      .filter((col) => col.hideable !== false)
                      .map((col) => {
                        const isVisible = !activeHidden.includes(col.id);
                        const lockedLast = isVisible && visibleColumns.length <= 1;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            aria-pressed={isVisible}
                            disabled={disabled || lockedLast}
                            onClick={() => handleToggleColumn(col.id)}
                            className={cn(
                              "flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm text-foreground transition-colors",
                              "hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring",
                              "disabled:cursor-not-allowed disabled:opacity-45",
                            )}
                          >
                            <span className="truncate">{col.header}</span>
                            <span
                              aria-hidden="true"
                              className={cn(
                                "inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors",
                                isVisible
                                  ? "border-fader-accent bg-fader-accent text-fader-accent-foreground"
                                  : "border-border-strong bg-card text-transparent",
                              )}
                            >
                              <Check className="size-3 stroke-[2.5]" />
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </PopoverContent>
              </Popover>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="relative w-full">
        <div
          ref={scrollerRef}
          onScroll={updateScrollEdge}
          className="w-full overflow-x-auto"
        >
          <table
          aria-label={resolvedTableLabel}
          className="w-full border-collapse text-sm"
        >
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="border-b border-border bg-surface-2/40 text-xs font-medium text-muted-foreground">
              {selectable ? (
                <th scope="col" className="w-11 px-3.5 py-2.5 text-left">
                  <div className="flex items-center justify-center">
                    <Checkbox
                      size="sm"
                      disabled={disabled || visibleRowIds.length === 0}
                      aria-label={t("selectAll")}
                      checked={
                        allVisibleSelected
                          ? true
                          : someVisibleSelected
                            ? "indeterminate"
                            : false
                      }
                      onCheckedChange={(checked) => handleToggleAllVisible(checked === true)}
                    />
                  </div>
                </th>
              ) : null}

              {visibleColumns.map((col) => {
                const isSortable = col.sortable !== false;
                const isSorted = activeSort?.column === col.id;
                const ariaSort = isSortable
                  ? isSorted
                    ? activeSort.direction === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                  : undefined;

                const sortStatusText = isSorted
                  ? activeSort.direction === "asc"
                    ? t("sortedAscending")
                    : t("sortedDescending")
                  : t("notSorted");

                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn(
                      "whitespace-nowrap px-3.5 py-2 font-medium",
                      alignClass(col.align),
                      col.className,
                    )}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={`${t("sortBy")} ${col.header}, ${sortStatusText}`}
                        onClick={() => handleHeaderSort(col)}
                        className={cn(
                          "group/sort inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 -mx-3.5 text-xs font-medium transition-colors",
                          "hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                          "disabled:cursor-not-allowed disabled:opacity-50",
                          isSorted ? "text-foreground" : "text-muted-foreground",
                          headerJustifyClass(col.align),
                        )}
                      >
                        <span>{col.header}</span>
                        <span
                          aria-hidden="true"
                          className="inline-flex size-3.5 shrink-0 items-center justify-center"
                        >
                          {isSorted && activeSort.direction === "asc" ? (
                            <ArrowUp className="size-3.5 text-foreground" />
                          ) : isSorted && activeSort.direction === "desc" ? (
                            <ArrowDown className="size-3.5 text-foreground" />
                          ) : (
                            <ArrowUpDown className="size-3 text-ink-3 transition-colors group-hover/sort:text-muted-foreground" />
                          )}
                        </span>
                      </button>
                    ) : (
                      <span className="inline-flex h-8 items-center text-xs font-medium">
                        {col.header}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-border/80">
            {filteredAndSortedRows.length > 0 ? (
              filteredAndSortedRows.map((entry, rowIndex) => {
                const isSelected = selectedSet.has(entry.id);
                const clampedFocusIndex = Math.min(
                  focusedRowIndex,
                  Math.max(0, filteredAndSortedRows.length - 1),
                );
                const isFocusable = rowIndex === clampedFocusIndex;

                return (
                  <tr
                    key={entry.id}
                    ref={(node) => {
                      rowRefs.current[rowIndex] = node;
                    }}
                    tabIndex={isFocusable ? 0 : -1}
                    data-selected={isSelected ? "" : undefined}
                    onFocus={() => setFocusedRowIndex(rowIndex)}
                    onKeyDown={(event) => handleRowKeyDown(event, rowIndex, entry.id)}
                    className={cn(
                      "transition-colors duration-150 ease-[var(--ease-fader-out)]",
                      "hover:bg-surface-2/55 focus-visible:bg-surface-2/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      isSelected && "bg-surface-2/75",
                    )}
                  >
                    {selectable ? (
                      <td className="w-11 px-3.5 py-2.5">
                        <div className="flex items-center justify-center">
                          <Checkbox
                            size="sm"
                            disabled={disabled}
                            aria-label={`${t("selectRow")}: ${entry.label}`}
                            checked={isSelected}
                            onCheckedChange={(checked) =>
                              handleToggleRow(entry.id, checked === true)
                            }
                          />
                        </div>
                      </td>
                    ) : null}

                    {visibleColumns.map((col) => {
                      const content = col.cell
                        ? col.cell(entry.row)
                        : String(readCellValue(entry.row, col) ?? "");
                      return (
                        <td
                          key={col.id}
                          className={cn(
                            "whitespace-nowrap px-3.5 py-3 text-[13.5px] leading-snug text-foreground",
                            alignClass(col.align),
                            col.className,
                          )}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={visibleColumns.length + (selectable ? 1 : 0)}
                  className="px-6 py-10 text-center"
                >
                  {emptyState ?? (
                    <div className="flex flex-col items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{t("emptyTitle")}</p>
                      <p className="text-xs text-muted-foreground">{t("emptyDescription")}</p>
                      {activeFilter ? (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            commitFilter("");
                            if (sound) playClick({ pitch: 0.9 });
                          }}
                          className={`mt-1 inline-flex h-8 cursor-pointer items-center rounded-full px-3.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 ${CHIP}`}
                        >
                          {t("resetFilter")}
                        </button>
                      ) : null}
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
        {scrollEdge.left ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-card via-card/80 to-transparent"
          />
        ) : null}
        {scrollEdge.right ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-card via-card/85 to-transparent"
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-2/25 px-3.5 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-mono tabular-nums">
            {filteredAndSortedRows.length} / {data.length} {t("showingRows")}
          </span>
          {scrollEdge.right || scrollEdge.left ? (
            <span className="font-mono text-[11px] text-ink-3" title={t("scrollHint")}>
              <span aria-hidden="true">↔</span>
              <span className="sr-only">{t("scrollHint")}</span>
            </span>
          ) : null}
        </div>

        <AnimatePresence initial={false}>
          {selectable && activeSelected.length > 0 ? (
            <motion.div
              key="selection-bar"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
              transition={swap}
              className="flex items-center gap-2"
            >
              <span className="font-mono font-medium text-foreground tabular-nums">
                {activeSelected.length} {t("selectedCount")}
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  commitSelected([]);
                  if (sound) playClick({ pitch: 0.88 });
                  // This bar unmounts with the selection; keep focus inside the table.
                  scrollerRef.current
                    ?.querySelector<HTMLElement>('thead [role="checkbox"]')
                    ?.focus();
                }}
                className={`inline-flex h-8 cursor-pointer items-center rounded-full px-3.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 ${CHIP}`}
              >
                {t("clearSelection")}
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </DataTableRoot>
  );
}
