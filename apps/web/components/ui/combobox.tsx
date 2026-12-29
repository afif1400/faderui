"use client";

import {
  type ComboboxArrowState,
  type ComboboxChangeOptions,
  type ComboboxChipState,
  type ComboboxChipsOverflowState,
  type ComboboxClearState,
  type ComboboxContentState,
  type ComboboxController,
  type ComboboxCreateState,
  type ComboboxEmptyState,
  type ComboboxInputState,
  type ComboboxItemIconState,
  type ComboboxItemIndicatorState,
  type ComboboxItemState,
  type ComboboxItemTextState,
  type ComboboxOpenChangeReason,
  type ComboboxQueryChangeReason,
  type ComboboxSelectAllState,
  type ComboboxStatusState,
  type ComboboxTriggerState,
  type ComboboxValueChangeReason,
  type ComboboxValueData,
  type ComboboxValueState,
  createComboboxController,
  type ListAnnouncement,
  type ListData,
  type ListFilter,
  type ListGroup,
  type ListHighlightDetails,
  type ListItem,
  type ListSeparator,
  type MatchSegment,
  Combobox as UiCombobox,
  ComboboxArrow as UiComboboxArrow,
  ComboboxChip as UiComboboxChip,
  ComboboxChipRemove as UiComboboxChipRemove,
  ComboboxChips as UiComboboxChips,
  ComboboxChipsOverflow as UiComboboxChipsOverflow,
  ComboboxClear as UiComboboxClear,
  ComboboxContent as UiComboboxContent,
  ComboboxCreate as UiComboboxCreate,
  ComboboxEmpty as UiComboboxEmpty,
  ComboboxGroup as UiComboboxGroup,
  ComboboxGroupLabel as UiComboboxGroupLabel,
  ComboboxInput as UiComboboxInput,
  ComboboxItem as UiComboboxItem,
  ComboboxItemIcon as UiComboboxItemIcon,
  ComboboxItemIndicator as UiComboboxItemIndicator,
  ComboboxItemText as UiComboboxItemText,
  ComboboxLabel as UiComboboxLabel,
  ComboboxList as UiComboboxList,
  ComboboxSelectAll as UiComboboxSelectAll,
  ComboboxSeparator as UiComboboxSeparator,
  ComboboxStatus as UiComboboxStatus,
  ComboboxTrigger as UiComboboxTrigger,
  ComboboxValue as UiComboboxValue,
  ComboboxValueIcon as UiComboboxValueIcon,
} from "@ui-sdk/react/combobox";
import { Check, ChevronDown, Minus, Plus, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
} from "react";
import { SPRING_LAYOUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import {
  type OpenChange,
  POPUP_MOTION_CLASS,
  ROW_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createComboboxController };
export type {
  ComboboxArrowState,
  ComboboxChangeOptions,
  ComboboxChipState,
  ComboboxChipsOverflowState,
  ComboboxClearState,
  ComboboxContentState,
  ComboboxController,
  ComboboxCreateState,
  ComboboxEmptyState,
  ComboboxInputState,
  ComboboxItemIconState,
  ComboboxItemIndicatorState,
  ComboboxItemState,
  ComboboxItemTextState,
  ComboboxOpenChangeReason,
  ComboboxQueryChangeReason,
  ComboboxSelectAllState,
  ComboboxStatusState,
  ComboboxTriggerState,
  ComboboxValueChangeReason,
  ComboboxValueData,
  ComboboxValueState,
  ListAnnouncement,
  ListData,
  ListFilter,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
  MatchSegment,
};

const COMBOBOX_PANEL = '[data-slot="combobox-content"]';

/** Default English labels and assistive messages for `Combobox` controls. */
export const comboboxMessages = {
  clear: "Clear selection",
  toggle: "Toggle options",
  removeChip: "Remove {label}",
  removeChipFallback: "Remove item",
  empty: "No options found.",
  pending: "Saving new option...",
  more: "{count} more",
  selectAll: "Select all",
};

export type ComboboxSize = "sm" | "md" | "lg";

const INPUT_SIZE_CLASSES: Record<ComboboxSize, string> = {
  sm: "h-8 px-3.5 text-xs rounded-full",
  md: "h-9 px-4 text-sm rounded-full",
  lg: "h-11 px-5 text-sm rounded-full",
};

type ComboboxContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  reduce: boolean;
  glide: boolean;
  setGlide: (next: boolean) => void;
  labels?: Partial<typeof comboboxMessages>;
};

const ComboboxContext = createContext<ComboboxContextValue | null>(null);

type ComboboxListMotionValue = {
  layoutId: string;
};

const ComboboxListMotionContext = createContext<ComboboxListMotionValue | null>(null);

type ComboboxChipContextValue = {
  label: string;
};

const ComboboxChipContext = createContext<ComboboxChipContextValue | null>(null);

// Spread over the union of single and multiple props. A plain `Omit` merges the union, and then
// `onValueChange` no longer knows the type of its value.
type WithoutPending<Props> = Props extends unknown ? Omit<Props, "pendingAnnouncement"> : never;

export type ComboboxProps<T = string, Multiple extends boolean | undefined = false> = WithoutPending<
  ComponentProps<typeof UiCombobox<T, Multiple>>
> & {
  /**
   * What screen readers hear once the Create part's `onCreate` has been pending for a second, so a
   * slow action doesn't pass in silence. Set it in the page's language. An empty string says nothing.
   * @defaultValue "Saving new option..."
   */
  pendingAnnouncement?: string;
  /**
   * Whether several items can be selected. The value is then a list, the list stays open as items toggle, and the input empties after each choice.
   * @defaultValue false
   */
  multiple?: boolean;
  /** The selected value, or a list of values with `multiple`. Pass it to control the combobox. Without `multiple`, `null` selects nothing. */
  value?: T | T[] | null;
  /** The value selected at first, or a list of values with `multiple`, when uncontrolled. A form reset returns to it. */
  defaultValue?: T | T[] | null;
  /** Play the mechanical tick sound when options are selected, removed, or cleared. Default: false */
  sound?: boolean;
  /** Localized accessible label and assistive message overrides. */
  labels?: Partial<typeof comboboxMessages>;
};

/**
 * Searchable single or multi-select combobox built on `@ui-sdk/react/combobox`.
 * Supports removable chips, match highlighting, gliding highlight motion, and opt-in sound.
 */
export function Combobox<T = string, Multiple extends boolean | undefined = false>({
  open: controlledOpen,
  defaultOpen,
  value: controlledValue,
  defaultValue,
  query: controlledQuery,
  defaultQuery,
  sound = false,
  labels,
  pendingAnnouncement,
  onOpenChange,
  onValueChange,
  children,
  ...props
}: ComboboxProps<T, Multiple>) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const [glide, setGlide] = useState(true);
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const reduce = useReducedMotion() ?? false;
  const t = useMessages("combobox", comboboxMessages, labels);
  const playTick = useSound(tickSound, { enabled: sound });

  const panel = usePanelMotion(resolvedOpen, { panel: COMBOBOX_PANEL });
  const refuseClose = useLayerBridge(resolvedOpen, COMBOBOX_PANEL);

  const handleOpenChange = useCallback(
    (
      next: boolean,
      details: Parameters<NonNullable<ComboboxProps<T, Multiple>["onOpenChange"]>>[1],
    ) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  const handleValueChange = useCallback(
    (next: unknown, details: { canceled?: boolean; reason?: string }) => {
      (onValueChange as ((v: unknown, d: typeof details) => void) | undefined)?.(next, details);
      if (details.canceled) return;
      if (
        sound &&
        (details.reason === "item-press" ||
          details.reason === "remove-press" ||
          details.reason === "clear-press")
      ) {
        playTick();
      }
    },
    [onValueChange, playTick, sound],
  );

  const contextValue = useMemo<ComboboxContextValue>(
    () => ({ contentRef: panel.ref, reduce, glide, setGlide, labels }),
    [panel.ref, reduce, glide, labels],
  );

  return (
    <ComboboxContext.Provider value={contextValue}>
      <UiCombobox<T, Multiple>
        {...(props as ComponentProps<typeof UiCombobox<T, Multiple>>)}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        value={controlledValue as never}
        defaultValue={(controlledValue === undefined ? defaultValue : undefined) as never}
        query={controlledQuery}
        defaultQuery={controlledQuery === undefined ? defaultQuery : undefined}
        pendingAnnouncement={pendingAnnouncement ?? t("pending")}
        onOpenChange={handleOpenChange}
        onValueChange={handleValueChange as never}
      >
        {children}
      </UiCombobox>
    </ComboboxContext.Provider>
  );
}

export type ComboboxLabelProps = ComponentProps<typeof UiComboboxLabel>;

/** Visible label connected to `ComboboxInput`. */
export function ComboboxLabel({ className, ...props }: ComboboxLabelProps) {
  return (
    <UiComboboxLabel
      {...props}
      className={withClasses(className, "mb-1.5 block text-sm font-medium text-foreground")}
    />
  );
}

export type ComboboxInputProps = Omit<ComponentProps<typeof UiComboboxInput>, "size"> & {
  /** Control height and text scale when rendered standalone. Default: "md" */
  size?: ComboboxSize;
};

/** Text input that filters options and displays the chosen label in single-select mode. */
export function ComboboxInput({
  size = "md",
  className,
  onKeyDown,
  ...props
}: ComboboxInputProps) {
  const ctx = useContext(ComboboxContext);

  return (
    <UiComboboxInput
      {...props}
      onKeyDown={(event) => {
        ctx?.setGlide(false);
        onKeyDown?.(event);
      }}
      className={withClasses(
        className,
        "w-full min-w-0 border border-border bg-card pointer-coarse:text-base text-foreground shadow-xs outline-none",
        "placeholder:text-muted-foreground/75",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
        INPUT_SIZE_CLASSES[size],
        "in-[[data-slot=combobox-chips]]:h-7 in-[[data-slot=combobox-chips]]:min-w-24 in-[[data-slot=combobox-chips]]:flex-1 in-[[data-slot=combobox-chips]]:rounded-none in-[[data-slot=combobox-chips]]:border-0 in-[[data-slot=combobox-chips]]:bg-transparent in-[[data-slot=combobox-chips]]:px-1 in-[[data-slot=combobox-chips]]:shadow-none in-[[data-slot=combobox-chips]]:focus-visible:ring-0",
        // With no chips before it, the input's text starts as far from the field's edge as a
        // standalone input's text does.
        "in-[[data-slot=combobox-chips]]:first:ps-2.5",
      )}
    />
  );
}

export type ComboboxTriggerProps = ComponentProps<typeof UiComboboxTrigger> & {
  /** Localized accessible label overrides for the trigger button. */
  labels?: Partial<typeof comboboxMessages>;
};

/** Button that opens and closes the options popup. */
export function ComboboxTrigger({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ComboboxTriggerProps) {
  const ctx = useContext(ComboboxContext);
  const t = useMessages("combobox", comboboxMessages, labels ?? ctx?.labels);

  return (
    <UiComboboxTrigger
      {...props}
      aria-label={ariaLabel ?? t("toggle")}
      className={withClasses(
        className,
        "group/trigger inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        CHIP,
        "transition-[border-color,background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-border-strong hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <ChevronDown
            aria-hidden="true"
            className="size-4 transition-transform duration-200 ease-[var(--ease-fader-out)] group-data-[open]/trigger:rotate-180 motion-reduce:transition-none"
          />
        )
      }
    </UiComboboxTrigger>
  );
}

export type ComboboxClearProps = ComponentProps<typeof UiComboboxClear> & {
  /** Localized accessible label overrides for the clear button. */
  labels?: Partial<typeof comboboxMessages>;
};

/** Button that clears both the selected value and the search query. */
export function ComboboxClear({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ComboboxClearProps) {
  const ctx = useContext(ComboboxContext);
  const t = useMessages("combobox", comboboxMessages, labels ?? ctx?.labels);

  return (
    <UiComboboxClear
      {...props}
      aria-label={ariaLabel ?? t("clear")}
      className={withClasses(
        className,
        "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    >
      {children ?? <X className="size-3.5" aria-hidden="true" />}
    </UiComboboxClear>
  );
}

export type ComboboxChipsProps = ComponentProps<typeof UiComboboxChips>;

/** Multi-select container framing selected `ComboboxChip` tags alongside `ComboboxInput`. */
export function ComboboxChips({ className, ...props }: ComboboxChipsProps) {
  return (
    <UiComboboxChips
      {...props}
      // Chips wrap onto more lines, so the field is never a pill: rounded-2xl stays close to
      // the pill inputs beside it on one line and still reads well when it grows.
      className={withClasses(
        className,
        "flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card px-1.5 py-1 text-sm text-foreground shadow-xs",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
        "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:focus-within:ring-destructive/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
      )}
    />
  );
}

export type ComboboxValueProps = ComponentProps<typeof UiComboboxValue> & {
  /** Localized overflow summary overrides when `maxLabels` is used. */
  labels?: Partial<typeof comboboxMessages>;
};

/** Projects the selected value or renders removable chips inside `ComboboxChips`. */
export function ComboboxValue({ labels, getMoreLabel, ...props }: ComboboxValueProps) {
  const ctx = useContext(ComboboxContext);
  const t = useMessages("combobox", comboboxMessages, labels ?? ctx?.labels);

  return (
    <UiComboboxValue
      {...props}
      getMoreLabel={getMoreLabel ?? ((count) => t("more", { count }))}
    />
  );
}

export type ComboboxChipProps<T = string> = ComponentProps<typeof UiComboboxChip<T>>;

/** Selected value pill rendered inside `ComboboxChips`. */
export function ComboboxChip<T = string>({
  className,
  children,
  ...props
}: ComboboxChipProps<T>) {
  return (
    <UiComboboxChip<T>
      {...(props as ComponentProps<typeof UiComboboxChip<T>>)}
      className={withClasses(
        className,
        "inline-flex select-none items-center gap-1 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium leading-4 text-foreground",
        // A trailing remove circle sits concentric with the chip's rounded end.
        "has-[>[data-slot=combobox-chip-remove]:last-child]:pe-0.5",
        "transition-[border-color,background-color,opacity] duration-150 ease-[var(--ease-fader-out)]",
        "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
        "data-[disabled]:opacity-55",
      )}
    >
      {(state) => (
        <ComboboxChipContext.Provider value={{ label: state.label }}>
          {children === undefined ? (
            <>
              <span>{state.label}</span>
              <ComboboxChipRemove />
            </>
          ) : typeof children === "function" ? (
            children(state)
          ) : (
            children
          )}
        </ComboboxChipContext.Provider>
      )}
    </UiComboboxChip>
  );
}

export type ComboboxChipRemoveProps = ComponentProps<typeof UiComboboxChipRemove> & {
  /** Localized accessible label overrides for the chip remove button. */
  labels?: Partial<typeof comboboxMessages>;
};

/** Remove button inside a `ComboboxChip` that deselects its value. */
export function ComboboxChipRemove({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ComboboxChipRemoveProps) {
  const ctx = useContext(ComboboxContext);
  const chip = useContext(ComboboxChipContext);
  const t = useMessages("combobox", comboboxMessages, labels ?? ctx?.labels);

  const defaultLabel = chip?.label
    ? t("removeChip", { label: chip.label })
    : t("removeChipFallback");

  return (
    <UiComboboxChipRemove
      {...props}
      aria-label={ariaLabel ?? defaultLabel}
      className={withClasses(
        className,
        "relative inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none",
        "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2",
        "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-3 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    >
      {children ?? <X className="size-3" aria-hidden="true" />}
    </UiComboboxChipRemove>
  );
}

export type ComboboxChipsOverflowProps = ComponentProps<typeof UiComboboxChipsOverflow>;

/** Badge reporting how many chips collapsed beyond the visible line in `ComboboxChips`. */
export function ComboboxChipsOverflow({ className, ...props }: ComboboxChipsOverflowProps) {
  return (
    <UiComboboxChipsOverflow
      {...props}
      className={withClasses(
        className,
        "inline-flex items-center rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums",
      )}
    />
  );
}

export type ComboboxValueIconProps = ComponentProps<typeof UiComboboxValueIcon>;

/** Projects the selected single item's `ComboboxItemIcon` beside `ComboboxInput`. */
export function ComboboxValueIcon({ className, ...props }: ComboboxValueIconProps) {
  return (
    <UiComboboxValueIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4",
      )}
    />
  );
}

export type ComboboxContentProps = Omit<ComponentProps<typeof UiComboboxContent>, "sideOffset"> & {
  /**
   * Gap between the input and the list, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
};

/** Animated floating popup surface holding filtered `ComboboxList` options. */
export function ComboboxContent({
  sideOffset = 6,
  className,
  ref,
  onPointerMove,
  children,
  ...props
}: ComboboxContentProps) {
  const ctx = useContext(ComboboxContext);
  const layoutId = useId();
  const listMotion = useMemo(() => ({ layoutId }), [layoutId]);

  return (
    <UiComboboxContent
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, ctx?.contentRef)}
      onPointerMove={(event) => {
        if (event.pointerType !== "touch") ctx?.setGlide(true);
        onPointerMove?.(event);
      }}
      className={withClasses(
        className,
        POPUP_MOTION_CLASS,
        "z-50 min-w-(--anchor-width) max-h-(--available-height) overflow-y-auto overscroll-contain rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.2)] outline-none",
        "data-[presentation=sheet]:w-full data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:border-b-0",
      )}
    >
      {(state) => (
        <ComboboxListMotionContext.Provider value={listMotion}>
          {typeof children === "function" ? children(state) : children}
        </ComboboxListMotionContext.Provider>
      )}
    </UiComboboxContent>
  );
}

function renderComboboxData(items: ListData<unknown>): ReactNode {
  let sepIndex = 0;
  let groupIndex = 0;

  return items.map((entry) => {
    if (typeof entry === "string") {
      return (
        <ComboboxItem key={entry} value={entry}>
          <ComboboxItemText />
          <ComboboxItemIndicator />
        </ComboboxItem>
      );
    }
    if ("type" in entry && entry.type === "separator") {
      sepIndex += 1;
      return <ComboboxSeparator key={`sep-${sepIndex}`} />;
    }
    if ("type" in entry && entry.type === "group") {
      groupIndex += 1;
      return (
        <ComboboxGroup key={`group-${entry.label ?? groupIndex}`}>
          {entry.label ? <ComboboxGroupLabel>{entry.label}</ComboboxGroupLabel> : null}
          {renderComboboxData(entry.items)}
        </ComboboxGroup>
      );
    }
    const item = entry as ListItem<unknown>;
    return (
      <ComboboxItem
        key={String(item.value)}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        keywords={item.keywords}
      >
        <ComboboxItemText />
        <ComboboxItemIndicator />
      </ComboboxItem>
    );
  });
}

export type ComboboxListProps = ComponentProps<typeof UiComboboxList>;

/** Listbox inside `ComboboxContent`; renders `items` automatically when empty. */
export function ComboboxList({ className, children, ...props }: ComboboxListProps) {
  return (
    <UiComboboxList
      {...props}
      className={withClasses(
        className,
        "flex flex-col outline-none transition-opacity duration-150 ease-[var(--ease-fader-out)] aria-busy:opacity-60",
      )}
    >
      {children ?? ((state) => renderComboboxData(state.items))}
    </UiComboboxList>
  );
}

export type ComboboxItemProps<T = string> = ComponentProps<typeof UiComboboxItem<T>>;

/** Selectable option row inside `ComboboxList` with gliding highlight backdrop. */
export function ComboboxItem<T = string>({
  className,
  children,
  ...props
}: ComboboxItemProps<T>) {
  const ctx = useContext(ComboboxContext);
  const listMotion = useContext(ComboboxListMotionContext);

  return (
    <UiComboboxItem<T>
      {...(props as ComponentProps<typeof UiComboboxItem<T>>)}
      data-menu-row=""
      className={withClasses(
        className,
        ROW_CLASS,
        "relative isolate flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "in-data-[has-icons]:not-data-[has-icon]:ps-8",
        "in-data-[modality=keyboard]:data-[highlighted]:ring-2 in-data-[modality=keyboard]:data-[highlighted]:ring-ring/40",
        "data-[selected]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
        !listMotion && "data-[highlighted]:bg-surface-2",
      )}
    >
      {(state) => (
        <>
          {state.highlighted && listMotion ? (
            <motion.span
              aria-hidden="true"
              layoutId={listMotion.layoutId}
              className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-surface-2"
              transition={ctx?.reduce || !ctx?.glide ? { duration: 0 } : SPRING_LAYOUT}
            />
          ) : null}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </UiComboboxItem>
  );
}

export type ComboboxItemTextProps = ComponentProps<typeof UiComboboxItemText>;

/** Option text that highlights characters matching the current search query. */
export function ComboboxItemText({ className, ...props }: ComboboxItemTextProps) {
  return (
    <UiComboboxItemText
      {...props}
      className={withClasses(
        className,
        "truncate [&_mark]:rounded-xs [&_mark]:bg-fader-accent/15 [&_mark]:px-0.5 [&_mark]:font-medium [&_mark]:text-foreground",
      )}
    />
  );
}

export type ComboboxItemIndicatorProps = ComponentProps<typeof UiComboboxItemIndicator>;

/** Check indicator rendered when its `ComboboxItem` is selected. */
export function ComboboxItemIndicator({
  className,
  children,
  ...props
}: ComboboxItemIndicatorProps) {
  return (
    <UiComboboxItemIndicator
      {...props}
      className={withClasses(
        className,
        "ml-auto inline-flex shrink-0 items-center justify-center text-fader-accent",
      )}
    >
      {children ??
        // `keepMounted` keeps the space of the check on an option that isn't selected, not the check.
        ((state) => (
          <Check className={cn("size-4", !state.selected && "invisible")} aria-hidden="true" />
        ))}
    </UiComboboxItemIndicator>
  );
}

export type ComboboxItemIconProps = ComponentProps<typeof UiComboboxItemIcon>;

/** Decorative leading icon slot inside `ComboboxItem`. */
export function ComboboxItemIcon({ className, ...props }: ComboboxItemIconProps) {
  return (
    <UiComboboxItemIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground data-[mirror]:rtl:-scale-x-100 [&_svg]:size-4",
      )}
    />
  );
}

export type ComboboxSelectAllProps = ComponentProps<typeof UiComboboxSelectAll> & {
  /** The row's label, or a function of its state that returns it. Without one the row shows the `selectAll` label, "Select all" in English. */
  children?: ReactNode | ((state: ComboboxSelectAllState) => ReactNode);
};

/** Multi-select option row that toggles all matching enabled options in its scope. */
export function ComboboxSelectAll({ className, children, ...props }: ComboboxSelectAllProps) {
  const ctx = useContext(ComboboxContext);
  const listMotion = useContext(ComboboxListMotionContext);
  const t = useMessages("combobox", comboboxMessages, ctx?.labels);

  return (
    <UiComboboxSelectAll
      {...props}
      data-menu-row=""
      className={withClasses(
        className,
        ROW_CLASS,
        "relative isolate flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-foreground outline-none",
        "in-data-[modality=keyboard]:data-[highlighted]:ring-2 in-data-[modality=keyboard]:data-[highlighted]:ring-ring/40",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
        !listMotion && "data-[highlighted]:bg-surface-2",
      )}
    >
      {(state) => (
        <>
          {state.highlighted && listMotion ? (
            <motion.span
              aria-hidden="true"
              layoutId={listMotion.layoutId}
              className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-surface-2"
              transition={ctx?.reduce || !ctx?.glide ? { duration: 0 } : SPRING_LAYOUT}
            />
          ) : null}
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-4 shrink-0 items-center justify-center rounded border",
              state.checked || state.indeterminate
                ? "border-fader-accent bg-fader-accent text-fader-accent-foreground"
                : "border-border-strong bg-card",
            )}
          >
            {state.checked ? (
              <Check className="size-3" />
            ) : state.indeterminate ? (
              <Minus className="size-3" />
            ) : null}
          </span>
          <span className="truncate">
            {typeof children === "function" ? children(state) : (children ?? t("selectAll"))}
          </span>
        </>
      )}
    </UiComboboxSelectAll>
  );
}

export type ComboboxCreateProps = ComponentProps<typeof UiComboboxCreate>;

/** Option row shown when the typed query does not match an existing option. */
export function ComboboxCreate({ className, children, ...props }: ComboboxCreateProps) {
  return (
    <UiComboboxCreate
      {...props}
      data-menu-row=""
      className={withClasses(
        className,
        ROW_CLASS,
        "relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "data-[highlighted]:bg-surface-2 data-[pending]:opacity-65",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : (
          <>
            <Plus className="size-4 shrink-0 text-fader-accent" aria-hidden="true" />
            <span className="truncate">{state.query}</span>
          </>
        )
      }
    </UiComboboxCreate>
  );
}

export type ComboboxGroupProps = ComponentProps<typeof UiComboboxGroup>;

/** Groups related `ComboboxItem` entries under a `ComboboxGroupLabel`. */
export function ComboboxGroup({ className, ...props }: ComboboxGroupProps) {
  return <UiComboboxGroup {...props} className={withClasses(className, "py-0.5")} />;
}

export type ComboboxGroupLabelProps = ComponentProps<typeof UiComboboxGroupLabel>;

/** Section heading inside a `ComboboxGroup`. */
export function ComboboxGroupLabel({ className, ...props }: ComboboxGroupLabelProps) {
  return (
    <UiComboboxGroupLabel
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
      )}
    />
  );
}

export type ComboboxSeparatorProps = ComponentProps<typeof UiComboboxSeparator>;

/** Divider separating option groups inside `ComboboxList`. */
export function ComboboxSeparator({ className, ...props }: ComboboxSeparatorProps) {
  return <UiComboboxSeparator {...props} className={withClasses(className, "my-1 h-px bg-border")} />;
}

export type ComboboxEmptyProps = ComponentProps<typeof UiComboboxEmpty> & {
  /** Localized fallback empty-state copy when no children are passed. */
  labels?: Partial<typeof comboboxMessages>;
};

/** Empty state shown inside `ComboboxContent` when no options match the query. */
export function ComboboxEmpty({ labels, className, children, ...props }: ComboboxEmptyProps) {
  const ctx = useContext(ComboboxContext);
  const t = useMessages("combobox", comboboxMessages, labels ?? ctx?.labels);

  return (
    <UiComboboxEmpty
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-3 text-center text-xs text-muted-foreground empty:h-0 empty:overflow-hidden empty:p-0",
      )}
    >
      {children ?? t("empty")}
    </UiComboboxEmpty>
  );
}

export type ComboboxStatusProps = ComponentProps<typeof UiComboboxStatus> & {
  /** Visually hide the live status region while keeping screen-reader announcements active. Default: false */
  visuallyHidden?: boolean;
};

/** Polite live region announcing match counts and async loading state. */
export function ComboboxStatus({
  visuallyHidden = false,
  className,
  ...props
}: ComboboxStatusProps) {
  return (
    <UiComboboxStatus
      {...props}
      className={withClasses(
        className,
        visuallyHidden
          ? "sr-only"
          : "px-2.5 py-1 text-xs text-muted-foreground empty:h-0 empty:overflow-hidden empty:p-0",
      )}
    />
  );
}

export type ComboboxArrowProps = ComponentProps<typeof UiComboboxArrow>;

/** Directional pointer arrow anchored to the active edge of `ComboboxContent`. */
export function ComboboxArrow({ className, ...props }: ComboboxArrowProps) {
  return (
    <UiComboboxArrow
      {...props}
      className={withClasses(
        className,
        "pointer-events-none size-2.5 rotate-45 border border-border bg-popover",
        "data-[side=bottom]:-top-[5px] data-[side=bottom]:border-r-0 data-[side=bottom]:border-b-0",
        "data-[side=top]:-bottom-[5px] data-[side=top]:border-t-0 data-[side=top]:border-l-0",
        "data-[side=left]:-right-[5px] data-[side=left]:border-b-0 data-[side=left]:border-l-0",
        "data-[side=right]:-left-[5px] data-[side=right]:border-t-0 data-[side=right]:border-r-0",
      )}
    />
  );
}
