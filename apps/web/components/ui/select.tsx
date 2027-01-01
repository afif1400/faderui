"use client";

import {
  createSelectController,
  type ListData,
  Select as UiSelect,
  SelectContent as UiSelectContent,
  type SelectFinalFocus,
  SelectGroup as UiSelectGroup,
  SelectGroupLabel as UiSelectGroupLabel,
  type SelectInitialFocus,
  SelectItem as UiSelectItem,
  SelectItemIndicator as UiSelectItemIndicator,
  SelectLabel as UiSelectLabel,
  SelectSeparator as UiSelectSeparator,
  SelectTrigger as UiSelectTrigger,
  SelectValue as UiSelectValue,
} from "@ui-sdk/react/select";
import { Check, ChevronDown } from "lucide-react";
import { type ComponentProps, createContext, type ReactNode, useCallback, useContext, useState } from "react";
import { CHIP } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import {
  type OpenChange,
  PANEL_CLASS,
  ROW_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { withClasses } from "@/lib/with-classes";

export { createSelectController };
export type { ListData };

const SELECT_PANEL = '[data-slot="select-content"]';

type SelectMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const SelectMotionContext = createContext<SelectMotionContextValue | null>(null);

type UiSelectProps<T, Multiple extends boolean | undefined> = ComponentProps<typeof UiSelect<T, Multiple>>;

export type SelectProps<T = string, Multiple extends boolean | undefined = false> =
  UiSelectProps<T, Multiple> & {
    /** Play the mechanical tick sound when a new option is chosen. Default: false */
    sound?: boolean;
    // Declared again so each row can say what the prop needs here; the types are UI SDK's own.
    /** The items as data. Add an empty `SelectContent` and it renders them as `SelectItem` rows, and the trigger can show labels and find items by typing before the list has ever opened. With no `SelectContent` at all, the list opens without Fader UI's styles. */
    items?: UiSelectProps<T, Multiple>["items"];
    /** Items shown instead of `items` while the search field is empty, like recent choices. This component ships no search field: add `SelectInput` and `SelectList` from `@ui-sdk/react/select`, or it does nothing. */
    emptyItems?: UiSelectProps<T, Multiple>["emptyItems"];
    /** The text in the search field, which filters the list. Pass it to control it. This component ships no search field: add `SelectInput` and `SelectList` from `@ui-sdk/react/select`, or it does nothing. */
    query?: UiSelectProps<T, Multiple>["query"];
    /** The search field's text at first, when uncontrolled. This component ships no search field: add `SelectInput` and `SelectList` from `@ui-sdk/react/select`, or it does nothing. */
    defaultQuery?: UiSelectProps<T, Multiple>["defaultQuery"];
    /** Runs when the search field's text wants to change. This component ships no search field: add `SelectInput` and `SelectList` from `@ui-sdk/react/select`, or it does nothing. */
    onQueryChange?: UiSelectProps<T, Multiple>["onQueryChange"];
    /**
     * How a search field narrows the list: `"contains"`, `"startsWith"`, a function of the item and the text, or `false` to keep every item. This component ships no search field: add `SelectInput` and `SelectList` from `@ui-sdk/react/select`, or it does nothing.
     * @defaultValue "contains"
     */
    filter?: UiSelectProps<T, Multiple>["filter"];
    /** What screen readers hear after typing pauses in the search field. Return null for nothing. This component ships no search field: add `SelectInput` and `SelectList` from `@ui-sdk/react/select`, or it does nothing. */
    announcement?: UiSelectProps<T, Multiple>["announcement"];
  };

/**
 * Animated popup select built on `@ui-sdk/react/select`.
 * Pointer openings drop in from the trigger with staggered rows; keyboard openings stay instant.
 */
export function Select<T = string, Multiple extends boolean | undefined = false>({
  open: controlledOpen,
  defaultOpen,
  sound = false,
  onOpenChange,
  onValueChange,
  children,
  ...props
}: SelectProps<T, Multiple>) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const playTick = useSound(tickSound, { enabled: sound });

  const panel = usePanelMotion(resolvedOpen, { panel: SELECT_PANEL });
  const refuseClose = useLayerBridge(resolvedOpen, SELECT_PANEL);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<SelectProps<T, Multiple>["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  const handleValueChange = useCallback(
    (value: unknown, details: { canceled: boolean }) => {
      (onValueChange as ((v: unknown, d: unknown) => void) | undefined)?.(value, details);
      if (details.canceled) return;
      if (sound) playTick();
    },
    [onValueChange, playTick, sound],
  );

  return (
    <SelectMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiSelect<T, Multiple>
        {...(props as ComponentProps<typeof UiSelect<T, Multiple>>)}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
        onValueChange={handleValueChange as ComponentProps<typeof UiSelect<T, Multiple>>["onValueChange"]}
      >
        {children}
      </UiSelect>
    </SelectMotionContext.Provider>
  );
}

export type SelectLabelProps = ComponentProps<typeof UiSelectLabel>;

/** Visible label wired to the `SelectTrigger`. */
export function SelectLabel({ className, ...props }: SelectLabelProps) {
  return (
    <UiSelectLabel
      {...props}
      className={withClasses(className, "mb-1.5 block text-sm font-medium text-foreground")}
    />
  );
}

export type SelectTriggerProps = ComponentProps<typeof UiSelectTrigger>;

/** Button trigger showing the current selection and opening the popup list. */
export function SelectTrigger({ className, children, ...props }: SelectTriggerProps) {
  return (
    <UiSelectTrigger
      {...props}
      className={withClasses(
        className,
        "group/trigger inline-flex h-9 w-full min-w-44 cursor-pointer items-center justify-between gap-2 rounded-full ps-4 pe-3 text-sm text-foreground outline-none",
        CHIP,
        "transition-[border-color,box-shadow,background-color,transform] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
      )}
    >
      {(state) => (
        <>
          {children === undefined ? <SelectValue /> : typeof children === "function" ? children(state) : children}
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-fader-out)] group-data-[open]/trigger:rotate-180 motion-reduce:transition-none"
          />
        </>
      )}
    </UiSelectTrigger>
  );
}

export type SelectValueProps = ComponentProps<typeof UiSelectValue>;

/** Displays the selected option's label or placeholder text inside `SelectTrigger`. */
export function SelectValue({ className, ...props }: SelectValueProps) {
  return (
    <UiSelectValue
      {...props}
      className={withClasses(
        className,
        "truncate text-left data-[placeholder]:text-muted-foreground",
      )}
    />
  );
}

export type SelectContentProps = Omit<
  ComponentProps<typeof UiSelectContent>,
  "finalFocus" | "initialFocus" | "sideOffset"
> & {
  /**
   * Where focus goes when the list opens. `"auto"` picks the selected option, or the list itself when a
   * touch opened it. `"content"` picks the list itself and `"none"` leaves focus where it is. A CSS
   * selector, an element or a function picks a specific element.
   * @defaultValue "auto"
   */
  initialFocus?: SelectInitialFocus;
  /**
   * Where focus goes when the list closes while focus is inside it. `"trigger"` returns it to the
   * trigger and `"none"` leaves it. A CSS selector, an element or a function picks a specific element.
   * @defaultValue "trigger"
   */
  finalFocus?: SelectFinalFocus;
  /**
   * Gap between the trigger and the list, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
};

/** The rows for `items` passed to `Select` as data, in the same parts an app writes by hand. */
function renderItems(items: ListData<unknown>): ReactNode {
  return items.map((entry, index) => {
    if (typeof entry === "string") {
      return (
        <SelectItem key={entry} value={entry}>
          {entry}
        </SelectItem>
      );
    }
    if ("type" in entry && entry.type === "separator") {
      // biome-ignore lint/suspicious/noArrayIndexKey: a separator has no identity but its place.
      return <SelectSeparator key={`separator-${index}`} />;
    }
    if ("type" in entry && entry.type === "group") {
      return (
        <SelectGroup key={`group-${entry.label ?? index}`}>
          {entry.label ? <SelectGroupLabel>{entry.label}</SelectGroupLabel> : null}
          {renderItems(entry.items)}
        </SelectGroup>
      );
    }
    const { value, label, disabled } = entry;
    return (
      <SelectItem
        key={typeof value === "string" ? value : `item-${index}`}
        value={value}
        label={label}
        disabled={disabled}
      >
        {label}
      </SelectItem>
    );
  });
}

/** Animated popup surface holding `SelectItem` options. Left empty, it renders the `items` of its `Select`. */
export function SelectContent({
  className,
  children,
  sideOffset = 6,
  ref,
  ...props
}: SelectContentProps) {
  const motion = useContext(SelectMotionContext);

  return (
    <UiSelectContent
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        PANEL_CLASS,
        "z-50 min-w-(--anchor-width) bg-popover p-1.5 text-popover-foreground",
      )}
    >
      {children ?? ((state) => renderItems(state.items ?? []))}
    </UiSelectContent>
  );
}

export type SelectItemProps<T = string> = ComponentProps<typeof UiSelectItem<T>>;

/** Selectable option row inside `SelectContent`. */
export function SelectItem<T = string>({
  className,
  children,
  ...props
}: SelectItemProps<T>) {
  return (
    <UiSelectItem
      {...props}
      data-menu-row=""
      className={withClasses(
        className,
        ROW_CLASS,
        "relative flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "data-[highlighted]:bg-surface-2 data-[selected]:font-medium",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    >
      {(state) => (
        <>
          <span className="truncate">{typeof children === "function" ? children(state) : children}</span>
          <UiSelectItemIndicator className="inline-flex shrink-0 items-center text-fader-accent">
            <Check className="size-4" aria-hidden="true" />
          </UiSelectItemIndicator>
        </>
      )}
    </UiSelectItem>
  );
}

export type SelectGroupProps = ComponentProps<typeof UiSelectGroup>;

/** Groups related `SelectItem` entries under a shared `SelectGroupLabel`. */
export function SelectGroup({ className, ...props }: SelectGroupProps) {
  return <UiSelectGroup {...props} className={withClasses(className, "py-0.5")} />;
}

export type SelectGroupLabelProps = ComponentProps<typeof UiSelectGroupLabel>;

/** Section heading inside a `SelectGroup`. */
export function SelectGroupLabel({ className, ...props }: SelectGroupLabelProps) {
  return (
    <UiSelectGroupLabel
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
      )}
    />
  );
}

export type SelectSeparatorProps = ComponentProps<typeof UiSelectSeparator>;

/** Visual divider between groups of options. */
export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return <UiSelectSeparator {...props} className={withClasses(className, "my-1 h-px bg-border")} />;
}
