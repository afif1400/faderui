"use client";

import {
  createTreeController,
  type TreeAnnouncement,
  type TreeCheckStrategy,
  type TreeCheckedState,
  type TreeController,
  type TreeItemData,
  type TreeMode,
  type TreeRow,
  type TreeValue,
  toggleTreeChecked,
  treeCheckedStates,
  treeFromPaths,
  Tree as UiTree,
  TreeGroup as UiTreeGroup,
  TreeItem as UiTreeItem,
  TreeItemCheckbox as UiTreeItemCheckbox,
  TreeItemIndicator as UiTreeItemIndicator,
  TreeItemLabel as UiTreeItemLabel,
  visibleTreeRows,
} from "@ui-sdk/react/tree";
import { Check, ChevronRight, LoaderCircle, Minus } from "lucide-react";
import { type ComponentProps, useCallback, useRef } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export {
  createTreeController,
  toggleTreeChecked,
  treeCheckedStates,
  treeFromPaths,
  visibleTreeRows,
};
export type {
  TreeAnnouncement,
  TreeCheckStrategy,
  TreeCheckedState,
  TreeController,
  TreeItemData,
  TreeMode,
  TreeRow,
  TreeValue,
};

/** Default English assistive announcements for Tree expansion, loading, and actions. */
export const treeMessages = {
  pending: "Opening item...",
  expanded: "Expanded",
  collapsed: "Collapsed",
  loading: "Loading {label}",
  loadFailed: "Could not load {label}. Try again.",
};

export type TreeProps<Mode extends TreeMode = "single"> = ComponentProps<
  typeof UiTree<Mode>
> & {
  /** Play the mechanical tick sound when expanding, selecting, or checking items. Default: false */
  sound?: boolean;
  /** Localized screen-reader announcement overrides. */
  labels?: Partial<typeof treeMessages>;
};

/**
 * Hierarchical tree view built on `@ui-sdk/react/tree`.
 * Supports expandable branches, single or multi-select, tri-state checkboxes, typeahead, and opt-in audio.
 */
export function Tree<Mode extends TreeMode = "single">({
  value,
  defaultValue,
  expanded,
  defaultExpanded,
  checked,
  defaultChecked,
  sound = false,
  labels,
  pendingAnnouncement,
  announcement,
  onValueChange,
  onExpandedChange,
  onCheckedChange,
  className,
  ...props
}: TreeProps<Mode>) {
  const playTick = useSound(tickSound, { enabled: sound });
  const lastSoundAtRef = useRef(0);
  const t = useMessages("tree", treeMessages, labels);

  const playOnce = useCallback(
    (pitch?: number) => {
      if (!sound) return;
      const now = Date.now();
      if (now - lastSoundAtRef.current < 24) return;
      lastSoundAtRef.current = now;
      playTick(pitch !== undefined ? { pitch } : undefined);
    },
    [playTick, sound],
  );

  const handleValueChange = useCallback(
    (
      next: TreeValue<Mode>,
      details: Parameters<NonNullable<TreeProps<Mode>["onValueChange"]>>[1],
    ) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      playOnce();
    },
    [onValueChange, playOnce],
  );

  const handleExpandedChange = useCallback(
    (
      next: string[],
      details: Parameters<NonNullable<TreeProps<Mode>["onExpandedChange"]>>[1],
    ) => {
      onExpandedChange?.(next, details);
      if (details.canceled) return;
      playOnce(1.04);
    },
    [onExpandedChange, playOnce],
  );

  const handleCheckedChange = useCallback(
    (
      next: string[],
      details: Parameters<NonNullable<TreeProps<Mode>["onCheckedChange"]>>[1],
    ) => {
      onCheckedChange?.(next, details);
      if (details.canceled) return;
      playOnce(0.96);
    },
    [onCheckedChange, playOnce],
  );

  const defaultAnnouncement = useCallback(
    (change: TreeAnnouncement) => {
      switch (change.type) {
        case "expanded":
          return t("expanded");
        case "collapsed":
          return t("collapsed");
        case "loading":
          return t("loading", { label: change.label });
        case "load-failed":
          return t("loadFailed", { label: change.label });
      }
    },
    [t],
  );

  return (
    <UiTree<Mode>
      {...(props as ComponentProps<typeof UiTree<Mode>>)}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      expanded={expanded}
      defaultExpanded={expanded === undefined ? defaultExpanded : undefined}
      checked={checked}
      defaultChecked={checked === undefined ? defaultChecked : undefined}
      pendingAnnouncement={pendingAnnouncement ?? t("pending")}
      announcement={announcement ?? defaultAnnouncement}
      onValueChange={handleValueChange}
      onExpandedChange={handleExpandedChange}
      onCheckedChange={handleCheckedChange}
      className={withClasses(
        className,
        "flex w-full flex-col gap-0.5 rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-xs outline-none",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-55",
      )}
    />
  );
}

export type TreeItemProps = ComponentProps<typeof UiTreeItem>;

/** Individual node in a `Tree`, holding a `TreeItemLabel` and optional nested `TreeGroup`. */
export function TreeItem({ className, ...props }: TreeItemProps) {
  return (
    <UiTreeItem
      {...props}
      className={withClasses(className, "group/tree-item flex flex-col outline-none")}
    />
  );
}

export type TreeItemLabelProps = ComponentProps<typeof UiTreeItemLabel>;

/** Clickable row surface naming its `TreeItem` and reflecting depth, selection, and focus state. */
export function TreeItemLabel({ className, ...props }: TreeItemLabelProps) {
  return (
    <UiTreeItemLabel
      {...props}
      className={withClasses(
        className,
        "relative flex cursor-pointer select-none items-center gap-2 rounded-lg pe-2.5 py-1.5 text-sm text-foreground no-underline outline-none",
        "ps-[calc((var(--tree-level,1)-1)*1.125rem+0.5rem)]",
        "transition-[background-color,color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2",
        "data-[selected]:bg-surface-2 data-[selected]:font-medium",
        "data-[current]:bg-surface-2 data-[current]:font-medium data-[current]:text-fader-accent",
        "group-focus-visible/tree-item:outline-2 group-focus-visible/tree-item:outline-offset-[-2px] group-focus-visible/tree-item:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:hover:bg-transparent",
        "data-[pending]:opacity-70",
      )}
    />
  );
}

export type TreeItemIndicatorProps = ComponentProps<typeof UiTreeItemIndicator>;

/** Animated expand/collapse chevron button for a branch `TreeItem`. */
export function TreeItemIndicator({
  className,
  children,
  ...props
}: TreeItemIndicatorProps) {
  return (
    <UiTreeItemIndicator
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground",
        "transition-colors duration-150 ease-[var(--ease-fader-out)] hover:text-foreground",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : state.loading ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-3.5 animate-spin motion-reduce:animate-none"
          />
        ) : (
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-3.5 transition-transform duration-150 ease-[var(--ease-fader-out)] motion-reduce:transition-none rtl:rotate-180",
              state.expanded && "rotate-90 rtl:rotate-90",
            )}
          />
        )
      }
    </UiTreeItemIndicator>
  );
}

export type TreeItemCheckboxProps = ComponentProps<typeof UiTreeItemCheckbox>;

/** Tri-state checkbox rendered inside `TreeItemLabel` when the parent `Tree` sets `checkable`. */
export function TreeItemCheckbox({
  className,
  children,
  ...props
}: TreeItemCheckboxProps) {
  return (
    <UiTreeItemCheckbox
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-border-strong bg-background text-fader-accent-foreground shadow-xs",
        "transition-[background-color,border-color] duration-150 ease-[var(--ease-fader-out)]",
        "data-[checked]:border-fader-accent data-[checked]:bg-fader-accent",
        "data-[indeterminate]:border-fader-accent data-[indeterminate]:bg-fader-accent",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : state.checked === "indeterminate" ? (
          <Minus className="size-3" strokeWidth={2.75} aria-hidden="true" />
        ) : state.checked === true ? (
          <Check className="size-3" strokeWidth={2.75} aria-hidden="true" />
        ) : null
      }
    </UiTreeItemCheckbox>
  );
}

export type TreeGroupProps = ComponentProps<typeof UiTreeGroup>;

/** Animated child branch container that expands and collapses using `--tree-group-height`. */
export function TreeGroup({ className, ...props }: TreeGroupProps) {
  return (
    <UiTreeGroup
      {...props}
      className={withClasses(
        className,
        "flex flex-col gap-0.5 overflow-hidden h-(--tree-group-height)",
        "transition-[height,opacity] duration-150 ease-[var(--ease-fader-out)]",
        "data-starting-style:h-0 data-starting-style:opacity-0",
        "data-ending-style:h-0 data-ending-style:opacity-0",
        "motion-reduce:transition-none",
      )}
    />
  );
}
