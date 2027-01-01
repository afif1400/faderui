"use client";

import {
  type AutocompleteArrowState,
  type AutocompleteChangeOptions,
  type AutocompleteClearState,
  type AutocompleteContentState,
  type AutocompleteController,
  type AutocompleteEmptyState,
  type AutocompleteInputState,
  type AutocompleteItemIconState,
  type AutocompleteItemState,
  type AutocompleteItemTextState,
  type AutocompleteOpenChangeReason,
  type AutocompleteStatusState,
  type AutocompleteSubmitDetails,
  type AutocompleteTriggerState,
  type AutocompleteValueChangeDetails,
  type AutocompleteValueChangeReason,
  createAutocompleteController,
  type ListAnnouncement,
  type ListData,
  type ListFilter,
  type ListGroup,
  type ListHighlightDetails,
  type ListItem,
  type ListSeparator,
  type MatchSegment,
  type SearchFilter,
  Autocomplete as UiAutocomplete,
  AutocompleteArrow as UiAutocompleteArrow,
  AutocompleteClear as UiAutocompleteClear,
  AutocompleteContent as UiAutocompleteContent,
  AutocompleteEmpty as UiAutocompleteEmpty,
  AutocompleteGroup as UiAutocompleteGroup,
  AutocompleteGroupLabel as UiAutocompleteGroupLabel,
  AutocompleteInput as UiAutocompleteInput,
  AutocompleteItem as UiAutocompleteItem,
  AutocompleteItemIcon as UiAutocompleteItemIcon,
  AutocompleteItemText as UiAutocompleteItemText,
  AutocompleteLabel as UiAutocompleteLabel,
  AutocompleteList as UiAutocompleteList,
  AutocompleteSeparator as UiAutocompleteSeparator,
  AutocompleteStatus as UiAutocompleteStatus,
  AutocompleteTrigger as UiAutocompleteTrigger,
} from "@ui-sdk/react/autocomplete";
import { ChevronDown, X } from "lucide-react";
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
import { withClasses } from "@/lib/with-classes";

export { createAutocompleteController };
export type {
  AutocompleteArrowState,
  AutocompleteChangeOptions,
  AutocompleteClearState,
  AutocompleteContentState,
  AutocompleteController,
  AutocompleteEmptyState,
  AutocompleteInputState,
  AutocompleteItemIconState,
  AutocompleteItemState,
  AutocompleteItemTextState,
  AutocompleteOpenChangeReason,
  AutocompleteStatusState,
  AutocompleteSubmitDetails,
  AutocompleteTriggerState,
  AutocompleteValueChangeDetails,
  AutocompleteValueChangeReason,
  ListAnnouncement,
  ListData,
  ListFilter,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
  MatchSegment,
  SearchFilter,
};

const AUTOCOMPLETE_PANEL = '[data-slot="autocomplete-content"]';

/** Default English labels and empty-state text for `Autocomplete` controls. */
export const autocompleteMessages = {
  clear: "Clear text",
  toggle: "Toggle suggestions",
  empty: "No suggestions found.",
};

export type AutocompleteSize = "sm" | "md" | "lg";

const INPUT_SIZE_CLASSES: Record<AutocompleteSize, string> = {
  sm: "h-8 px-3.5 text-xs rounded-full",
  md: "h-9 px-4 text-sm rounded-full",
  lg: "h-11 px-5 text-sm rounded-full",
};

type AutocompleteContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  reduce: boolean;
  glide: boolean;
  setGlide: (next: boolean) => void;
  labels?: Partial<typeof autocompleteMessages>;
};

const AutocompleteContext = createContext<AutocompleteContextValue | null>(null);

type AutocompleteListMotionValue = {
  layoutId: string;
};

const AutocompleteListMotionContext = createContext<AutocompleteListMotionValue | null>(null);

export type AutocompleteProps = ComponentProps<typeof UiAutocomplete> & {
  /** Play the mechanical tick sound when a suggestion is chosen or cleared. Default: false */
  sound?: boolean;
  /** Localized accessible label and empty-state overrides for child parts. */
  labels?: Partial<typeof autocompleteMessages>;
};

/**
 * Freeform text field with filtered suggestion popup built on `@ui-sdk/react/autocomplete`.
 * Supports inline completion, match highlighting, gliding row highlight, and opt-in sound.
 */
export function Autocomplete({
  open: controlledOpen,
  defaultOpen,
  value: controlledValue,
  defaultValue,
  sound = false,
  labels,
  onOpenChange,
  onValueChange,
  children,
  ...props
}: AutocompleteProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const [glide, setGlide] = useState(true);
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const reduce = useReducedMotion() ?? false;
  const playTick = useSound(tickSound, { enabled: sound });

  const panel = usePanelMotion(resolvedOpen, { panel: AUTOCOMPLETE_PANEL });
  const refuseClose = useLayerBridge(resolvedOpen, AUTOCOMPLETE_PANEL);

  const handleOpenChange = useCallback<NonNullable<AutocompleteProps["onOpenChange"]>>(
    (next, details) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  const handleValueChange = useCallback<NonNullable<AutocompleteProps["onValueChange"]>>(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      if (sound && (details.reason === "item-press" || details.reason === "clear-press")) {
        playTick();
      }
    },
    [onValueChange, playTick, sound],
  );

  const contextValue = useMemo<AutocompleteContextValue>(
    () => ({ contentRef: panel.ref, reduce, glide, setGlide, labels }),
    [panel.ref, reduce, glide, labels],
  );

  return (
    <AutocompleteContext.Provider value={contextValue}>
      <UiAutocomplete
        {...props}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        value={controlledValue}
        defaultValue={controlledValue === undefined ? defaultValue : undefined}
        onOpenChange={handleOpenChange}
        onValueChange={handleValueChange}
      >
        {children}
      </UiAutocomplete>
    </AutocompleteContext.Provider>
  );
}

export type AutocompleteLabelProps = ComponentProps<typeof UiAutocompleteLabel>;

/** Visible label connected to `AutocompleteInput`. */
export function AutocompleteLabel({ className, ...props }: AutocompleteLabelProps) {
  return (
    <UiAutocompleteLabel
      {...props}
      className={withClasses(className, "mb-1.5 block text-sm font-medium text-foreground")}
    />
  );
}

export type AutocompleteInputProps = Omit<ComponentProps<typeof UiAutocompleteInput>, "size"> & {
  /** Control height and text scale. Default: "md" */
  size?: AutocompleteSize;
};

/** Freeform combobox text field that filters and accepts suggestions. */
export function AutocompleteInput({
  size = "md",
  className,
  onKeyDown,
  ...props
}: AutocompleteInputProps) {
  const ctx = useContext(AutocompleteContext);

  return (
    <UiAutocompleteInput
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
      )}
    />
  );
}

export type AutocompleteTriggerProps = ComponentProps<typeof UiAutocompleteTrigger> & {
  /** Localized accessible label overrides for the toggle button. */
  labels?: Partial<typeof autocompleteMessages>;
};

/** Optional button that opens and closes the suggestion popup without typing. */
export function AutocompleteTrigger({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: AutocompleteTriggerProps) {
  const ctx = useContext(AutocompleteContext);
  const t = useMessages("autocomplete", autocompleteMessages, labels ?? ctx?.labels);

  return (
    <UiAutocompleteTrigger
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
    </UiAutocompleteTrigger>
  );
}

export type AutocompleteClearProps = ComponentProps<typeof UiAutocompleteClear> & {
  /** Localized accessible label overrides for the clear button. */
  labels?: Partial<typeof autocompleteMessages>;
};

/** Button that clears the input text and keeps focus in `AutocompleteInput`. */
export function AutocompleteClear({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: AutocompleteClearProps) {
  const ctx = useContext(AutocompleteContext);
  const t = useMessages("autocomplete", autocompleteMessages, labels ?? ctx?.labels);

  return (
    <UiAutocompleteClear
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
    </UiAutocompleteClear>
  );
}

export type AutocompleteContentProps = Omit<ComponentProps<typeof UiAutocompleteContent>, "sideOffset"> & {
  /**
   * Gap between the field and the suggestions, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
};

/** Positioned popup surface holding filtered suggestions with spring entrance and exit motion. */
export function AutocompleteContent({
  sideOffset = 6,
  className,
  ref,
  onPointerMove,
  children,
  ...props
}: AutocompleteContentProps) {
  const ctx = useContext(AutocompleteContext);
  const layoutId = useId();
  const listMotion = useMemo(() => ({ layoutId }), [layoutId]);

  return (
    <UiAutocompleteContent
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
        <AutocompleteListMotionContext.Provider value={listMotion}>
          {typeof children === "function" ? children(state) : children}
        </AutocompleteListMotionContext.Provider>
      )}
    </UiAutocompleteContent>
  );
}

function renderDataItems(items: ListData<string>): ReactNode {
  let sepIndex = 0;
  let groupIndex = 0;

  return items.map((entry) => {
    if (typeof entry === "string") {
      return (
        <AutocompleteItem key={entry} value={entry}>
          <AutocompleteItemText />
        </AutocompleteItem>
      );
    }
    if ("type" in entry && entry.type === "separator") {
      sepIndex += 1;
      return <AutocompleteSeparator key={`sep-${sepIndex}`} />;
    }
    if ("type" in entry && entry.type === "group") {
      groupIndex += 1;
      return (
        <AutocompleteGroup key={`group-${entry.label ?? groupIndex}`}>
          {entry.label ? <AutocompleteGroupLabel>{entry.label}</AutocompleteGroupLabel> : null}
          {renderDataItems(entry.items)}
        </AutocompleteGroup>
      );
    }
    const item = entry as ListItem<string>;
    return (
      <AutocompleteItem
        key={item.value}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        keywords={item.keywords}
      >
        <AutocompleteItemText />
      </AutocompleteItem>
    );
  });
}

export type AutocompleteListProps = ComponentProps<typeof UiAutocompleteList>;

/** Listbox inside `AutocompleteContent`; renders `items` automatically when empty. */
export function AutocompleteList({ className, children, ...props }: AutocompleteListProps) {
  return (
    <UiAutocompleteList
      {...props}
      className={withClasses(
        className,
        "flex flex-col outline-none transition-opacity duration-150 ease-[var(--ease-fader-out)] aria-busy:opacity-60",
      )}
    >
      {children ?? ((state) => renderDataItems(state.items))}
    </UiAutocompleteList>
  );
}

export type AutocompleteItemProps = ComponentProps<typeof UiAutocompleteItem>;

/** Individual suggestion row with gliding highlight backdrop and keyboard focus cue. */
export function AutocompleteItem({ className, children, ...props }: AutocompleteItemProps) {
  const ctx = useContext(AutocompleteContext);
  const listMotion = useContext(AutocompleteListMotionContext);

  return (
    <UiAutocompleteItem
      {...props}
      data-menu-row=""
      className={withClasses(
        className,
        ROW_CLASS,
        "relative isolate flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "in-data-[has-icons]:not-data-[has-icon]:ps-8",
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
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </UiAutocompleteItem>
  );
}

export type AutocompleteItemTextProps = ComponentProps<typeof UiAutocompleteItemText>;

/** Suggestion label that highlights characters matching the current input text. */
export function AutocompleteItemText({ className, ...props }: AutocompleteItemTextProps) {
  return (
    <UiAutocompleteItemText
      {...props}
      className={withClasses(
        className,
        "truncate [&_mark]:rounded-xs [&_mark]:bg-fader-accent/15 [&_mark]:px-0.5 [&_mark]:font-medium [&_mark]:text-foreground",
      )}
    />
  );
}

export type AutocompleteItemIconProps = ComponentProps<typeof UiAutocompleteItemIcon>;

/** Decorative leading icon inside `AutocompleteItem`, ignored by filtering and screen readers. */
export function AutocompleteItemIcon({ className, ...props }: AutocompleteItemIconProps) {
  return (
    <UiAutocompleteItemIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground data-[mirror]:rtl:-scale-x-100 [&_svg]:size-4",
      )}
    />
  );
}

export type AutocompleteGroupProps = ComponentProps<typeof UiAutocompleteGroup>;

/** Groups related `AutocompleteItem` rows under an `AutocompleteGroupLabel`. */
export function AutocompleteGroup({ className, ...props }: AutocompleteGroupProps) {
  return <UiAutocompleteGroup {...props} className={withClasses(className, "py-0.5")} />;
}

export type AutocompleteGroupLabelProps = ComponentProps<typeof UiAutocompleteGroupLabel>;

/** Section heading naming an `AutocompleteGroup`. */
export function AutocompleteGroupLabel({ className, ...props }: AutocompleteGroupLabelProps) {
  return (
    <UiAutocompleteGroupLabel
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
      )}
    />
  );
}

export type AutocompleteSeparatorProps = ComponentProps<typeof UiAutocompleteSeparator>;

/** Divider line between suggestion groups. */
export function AutocompleteSeparator({ className, ...props }: AutocompleteSeparatorProps) {
  return <UiAutocompleteSeparator {...props} className={withClasses(className, "my-1 h-px bg-border")} />;
}

export type AutocompleteEmptyProps = ComponentProps<typeof UiAutocompleteEmpty> & {
  /** Localized fallback empty-state copy when no children are passed. */
  labels?: Partial<typeof autocompleteMessages>;
};

/** Empty state shown inside `AutocompleteContent` when no suggestion matches the query. */
export function AutocompleteEmpty({
  labels,
  className,
  children,
  ...props
}: AutocompleteEmptyProps) {
  const ctx = useContext(AutocompleteContext);
  const t = useMessages("autocomplete", autocompleteMessages, labels ?? ctx?.labels);

  return (
    <UiAutocompleteEmpty
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-3 text-center text-xs text-muted-foreground empty:h-0 empty:overflow-hidden empty:p-0",
      )}
    >
      {children ?? t("empty")}
    </UiAutocompleteEmpty>
  );
}

export type AutocompleteStatusProps = ComponentProps<typeof UiAutocompleteStatus> & {
  /** Visually hide the live status region while keeping screen-reader announcements active. Default: false */
  visuallyHidden?: boolean;
};

/** Polite live region announcing result counts and loading state. */
export function AutocompleteStatus({
  visuallyHidden = false,
  className,
  ...props
}: AutocompleteStatusProps) {
  return (
    <UiAutocompleteStatus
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

export type AutocompleteArrowProps = ComponentProps<typeof UiAutocompleteArrow>;

/** Directional pointer arrow anchored to the active edge of `AutocompleteContent`. */
export function AutocompleteArrow({ className, ...props }: AutocompleteArrowProps) {
  return (
    <UiAutocompleteArrow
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
