"use client";

import {
  createPaginationController,
  type PaginationController,
  type PaginationPageChangeReason,
  type PaginationRangeItem,
  type PaginationState,
  paginationRange,
  Pagination as UiPagination,
  PaginationEllipsis as UiPaginationEllipsis,
  PaginationFirst as UiPaginationFirst,
  PaginationItem as UiPaginationItem,
  PaginationLast as UiPaginationLast,
  PaginationLink as UiPaginationLink,
  PaginationList as UiPaginationList,
  PaginationNext as UiPaginationNext,
  PaginationPrevious as UiPaginationPrevious,
} from "@ui-sdk/react/pagination";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";
import { type ComponentProps, createContext, useCallback, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { KEY } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createPaginationController, paginationRange };
export type {
  PaginationController,
  PaginationPageChangeReason,
  PaginationRangeItem,
  PaginationState,
};

/** Default English labels for Pagination landmark and navigation steps. */
export const paginationMessages = {
  navigation: "Pagination",
  previous: "Previous",
  next: "Next",
  first: "First page",
  last: "Last page",
};

type PaginationMessagesContextValue = Partial<typeof paginationMessages> | undefined;

const PaginationMessagesContext = createContext<PaginationMessagesContextValue>(undefined);

const CONTROL_BASE = cn(
  "inline-flex h-9 min-w-9 max-sm:h-8 max-sm:min-w-8 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full border border-transparent px-2.5 text-sm font-medium text-foreground no-underline",
  "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
  "hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:hover:bg-transparent data-[disabled]:active:scale-100",
);

export type PaginationProps = ComponentProps<typeof UiPagination> & {
  /** Play the mechanical tick sound when the active page changes. Default: false */
  sound?: boolean;
  /** Localized accessible labels for the landmark and step controls. */
  labels?: Partial<typeof paginationMessages>;
};

/**
 * Accessible page navigation landmark built on `@ui-sdk/react/pagination`.
 * Supports buttons or router links via `getHref`, sibling/boundary ranges, localization, and tactile press feedback.
 */
export function Pagination({
  page,
  defaultPage,
  sound = false,
  labels,
  onPageChange,
  "aria-label": ariaLabel,
  className,
  ...props
}: PaginationProps) {
  const playTick = useSound(tickSound, { enabled: sound });
  const t = useMessages("pagination", paginationMessages, labels);

  const handlePageChange = useCallback(
    (nextPage: number, details: Parameters<NonNullable<PaginationProps["onPageChange"]>>[1]) => {
      onPageChange?.(nextPage, details);
      if (details.canceled) return;
      if (sound) playTick();
    },
    [onPageChange, playTick, sound],
  );

  return (
    <PaginationMessagesContext.Provider value={labels}>
      <UiPagination
        {...props}
        page={page}
        defaultPage={page === undefined ? defaultPage : undefined}
        onPageChange={handlePageChange}
        aria-label={ariaLabel ?? t("navigation")}
        className={withClasses(className, "inline-flex items-center")}
      />
    </PaginationMessagesContext.Provider>
  );
}

export type PaginationListProps = ComponentProps<typeof UiPaginationList>;

/** Horizontal list holding `PaginationItem` entries. */
export function PaginationList({ className, ...props }: PaginationListProps) {
  return (
    <UiPaginationList
      {...props}
      className={withClasses(className, "m-0 flex list-none flex-wrap items-center justify-center gap-1 p-0 max-sm:gap-x-0")}
    />
  );
}

export type PaginationItemProps = ComponentProps<typeof UiPaginationItem>;

/** Individual list item wrapping a page link, step button, or ellipsis. */
export function PaginationItem({ className, ...props }: PaginationItemProps) {
  return <UiPaginationItem {...props} className={withClasses(className, "flex items-center")} />;
}

export type PaginationLinkProps = ComponentProps<typeof UiPaginationLink>;

/** Interactive button or link for a specific page number with active current-page styling. */
export function PaginationLink({ className, ...props }: PaginationLinkProps) {
  return (
    <UiPaginationLink
      {...props}
      // A page number works like an icon: 8 px side padding keeps one and two digit pages
      // inside the 36 px circle, where the text-button padding would stretch them into pills.
      className={(state) =>
        cn(
          CONTROL_BASE,
          "px-2 tabular-nums",
          "data-[current]:border-fader-accent data-[current]:bg-fader-accent data-[current]:text-fader-accent-foreground data-[current]:hover:bg-fader-accent",
          state.current && KEY,
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}

export type PaginationPreviousProps = ComponentProps<typeof UiPaginationPrevious> & {
  /** Render only the chevron icon and hide the visible label (kept for screen readers). Default: false */
  iconOnly?: boolean;
  /** Localized label overrides for the previous control. */
  labels?: Partial<typeof paginationMessages>;
};

/** Step button or link that navigates to the previous page. */
export function PaginationPrevious({
  iconOnly = false,
  labels,
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: PaginationPreviousProps) {
  const inherited = useContext(PaginationMessagesContext);
  const t = useMessages("pagination", paginationMessages, labels ?? inherited);

  return (
    <UiPaginationPrevious
      {...props}
      aria-label={ariaLabel ?? (iconOnly && children === undefined ? t("previous") : undefined)}
      className={withClasses(className, CONTROL_BASE, iconOnly ? "px-0" : "px-4")}
    >
      {children ?? (
        <>
          <ChevronLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          {iconOnly ? null : <span>{t("previous")}</span>}
        </>
      )}
    </UiPaginationPrevious>
  );
}

export type PaginationNextProps = ComponentProps<typeof UiPaginationNext> & {
  /** Render only the chevron icon and hide the visible label (kept for screen readers). Default: false */
  iconOnly?: boolean;
  /** Localized label overrides for the next control. */
  labels?: Partial<typeof paginationMessages>;
};

/** Step button or link that navigates to the next page. */
export function PaginationNext({
  iconOnly = false,
  labels,
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: PaginationNextProps) {
  const inherited = useContext(PaginationMessagesContext);
  const t = useMessages("pagination", paginationMessages, labels ?? inherited);

  return (
    <UiPaginationNext
      {...props}
      aria-label={ariaLabel ?? (iconOnly && children === undefined ? t("next") : undefined)}
      className={withClasses(className, CONTROL_BASE, iconOnly ? "px-0" : "px-4")}
    >
      {children ?? (
        <>
          {iconOnly ? null : <span>{t("next")}</span>}
          <ChevronRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
        </>
      )}
    </UiPaginationNext>
  );
}

export type PaginationFirstProps = ComponentProps<typeof UiPaginationFirst> & {
  /** Localized label overrides for the first-page control. */
  labels?: Partial<typeof paginationMessages>;
};

/** Step button or link that jumps directly to the first page. */
export function PaginationFirst({
  labels,
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: PaginationFirstProps) {
  const inherited = useContext(PaginationMessagesContext);
  const t = useMessages("pagination", paginationMessages, labels ?? inherited);

  return (
    <UiPaginationFirst
      {...props}
      aria-label={ariaLabel ?? (children === undefined ? t("first") : undefined)}
      className={withClasses(className, CONTROL_BASE, "px-0")}
    >
      {children ?? <ChevronsLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />}
    </UiPaginationFirst>
  );
}

export type PaginationLastProps = ComponentProps<typeof UiPaginationLast> & {
  /** Localized label overrides for the last-page control. */
  labels?: Partial<typeof paginationMessages>;
};

/** Step button or link that jumps directly to the last page. */
export function PaginationLast({
  labels,
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: PaginationLastProps) {
  const inherited = useContext(PaginationMessagesContext);
  const t = useMessages("pagination", paginationMessages, labels ?? inherited);

  return (
    <UiPaginationLast
      {...props}
      aria-label={ariaLabel ?? (children === undefined ? t("last") : undefined)}
      className={withClasses(className, CONTROL_BASE, "px-0")}
    >
      {children ?? <ChevronsRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />}
    </UiPaginationLast>
  );
}

export type PaginationEllipsisProps = ComponentProps<typeof UiPaginationEllipsis>;

/** Visual gap marker between non-adjacent page numbers, hidden from screen readers. */
export function PaginationEllipsis({
  className,
  children,
  ...props
}: PaginationEllipsisProps) {
  return (
    <UiPaginationEllipsis
      {...props}
      className={withClasses(
        className,
        "inline-flex size-9 max-sm:size-8 select-none items-center justify-center text-muted-foreground",
      )}
    >
      {children ?? <MoreHorizontal className="size-4" aria-hidden="true" />}
    </UiPaginationEllipsis>
  );
}
