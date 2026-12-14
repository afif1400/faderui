"use client";

import {
  type ListData,
  Select as UiSelect,
  SelectContent as UiSelectContent,
  SelectGroup as UiSelectGroup,
  SelectGroupLabel as UiSelectGroupLabel,
  SelectItem as UiSelectItem,
  SelectItemIndicator as UiSelectItemIndicator,
  SelectLabel as UiSelectLabel,
  SelectSeparator as UiSelectSeparator,
  SelectTrigger as UiSelectTrigger,
  SelectValue as UiSelectValue,
} from "@ui-sdk/react/select";
import { Check, ChevronDown } from "lucide-react";
import { type ComponentProps, createContext, useCallback, useContext, useState } from "react";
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
import { cn } from "@/lib/utils";

export type { ListData };

const SELECT_PANEL = '[data-slot="select-content"]';

type SelectMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const SelectMotionContext = createContext<SelectMotionContextValue | null>(null);

export type SelectProps<T = string, Multiple extends boolean | undefined = false> =
  ComponentProps<typeof UiSelect<T, Multiple>> & {
    /** Play the mechanical tick sound when a new option is chosen. Default: false */
    sound?: boolean;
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
    (value: unknown, details: unknown) => {
      if (sound) playTick();
      (onValueChange as ((v: unknown, d: unknown) => void) | undefined)?.(value, details);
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
      className={cn("mb-1.5 block text-sm font-medium text-foreground", className)}
    />
  );
}

export type SelectTriggerProps = ComponentProps<typeof UiSelectTrigger>;

/** Button trigger showing the current selection and opening the popup list. */
export function SelectTrigger({ className, children, ...props }: SelectTriggerProps) {
  return (
    <UiSelectTrigger
      {...props}
      className={cn(
        "group/trigger inline-flex h-9 w-full min-w-44 cursor-pointer items-center justify-between gap-2 rounded-full border border-border bg-card ps-4 pe-3 text-sm text-foreground shadow-xs outline-none",
        "transition-[border-color,box-shadow,background-color,transform] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        className,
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
      className={cn(
        "truncate text-left data-[placeholder]:text-muted-foreground",
        className,
      )}
    />
  );
}

export type SelectContentProps = ComponentProps<typeof UiSelectContent>;

/** Animated popup surface holding `SelectItem` options. */
export function SelectContent({
  className,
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
      className={cn(
        PANEL_CLASS,
        "z-50 min-w-(--anchor-width) bg-popover p-1.5 text-popover-foreground",
        className,
      )}
    />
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
      className={cn(
        ROW_CLASS,
        "relative flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "data-[highlighted]:bg-surface-2 data-[selected]:font-medium",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
        className,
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
  return <UiSelectGroup {...props} className={cn("py-0.5", className)} />;
}

export type SelectGroupLabelProps = ComponentProps<typeof UiSelectGroupLabel>;

/** Section heading inside a `SelectGroup`. */
export function SelectGroupLabel({ className, ...props }: SelectGroupLabelProps) {
  return (
    <UiSelectGroupLabel
      {...props}
      className={cn(
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
        className,
      )}
    />
  );
}

export type SelectSeparatorProps = ComponentProps<typeof UiSelectSeparator>;

/** Visual divider between groups of options. */
export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return <UiSelectSeparator {...props} className={cn("my-1 h-px bg-border", className)} />;
}
