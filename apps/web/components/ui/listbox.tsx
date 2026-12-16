"use client";

import {
  createListboxController,
  type ListData,
  Listbox as UiListbox,
  ListboxGroup as UiListboxGroup,
  ListboxGroupLabel as UiListboxGroupLabel,
  ListboxItem as UiListboxItem,
  ListboxItemIcon as UiListboxItemIcon,
  ListboxItemIndicator as UiListboxItemIndicator,
  ListboxSeparator as UiListboxSeparator,
} from "@ui-sdk/react/listbox";
import { Check } from "lucide-react";
import type { ComponentProps } from "react";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createListboxController };
export type { ListData };

export type ListboxProps<T = string, Multiple extends boolean | undefined = false> = ComponentProps<
  typeof UiListbox<T, Multiple>
> & {
  /** Play the mechanical tick sound when the selected option changes. Default: false */
  sound?: boolean;
};

/**
 * Always-visible single or multi-select list built on `@ui-sdk/react/listbox`.
 * Supports roving focus, typeahead, Shift range selection, horizontal layout, and form submission.
 */
export function Listbox<T = string, Multiple extends boolean | undefined = false>({
  sound = false,
  className,
  onValueChange,
  items,
  children,
  ...props
}: ListboxProps<T, Multiple>) {
  const playTick = useSound(tickSound, { enabled: sound });

  const handleValueChange = (value: unknown, details: unknown) => {
    (onValueChange as ((v: unknown, d: unknown) => void) | undefined)?.(value, details);
    if ((details as { canceled?: boolean } | undefined)?.canceled) return;
    if (sound) playTick();
  };

  return (
    <UiListbox<T, Multiple>
      {...(props as ComponentProps<typeof UiListbox<T, Multiple>>)}
      items={items}
      onValueChange={handleValueChange as never}
      className={withClasses(
        className,
        "flex w-full flex-col gap-0.5 rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-xs outline-none",
        "data-[orientation=horizontal]:w-auto data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:items-center data-[orientation=horizontal]:gap-1",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
      )}
    >
      {children ?? (items ? <ListboxDataRows<T> items={items} /> : null)}
    </UiListbox>
  );
}

export type ListboxItemProps<T = string> = ComponentProps<typeof UiListboxItem<T>>;

/** Selectable option row inside `Listbox`. */
export function ListboxItem<T = string>({ className, ...props }: ListboxItemProps<T>) {
  return (
    <UiListboxItem<T>
      {...(props as ComponentProps<typeof UiListboxItem<T>>)}
      className={withClasses(
        className,
        "group/item relative flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "transition-[background-color,color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 data-[highlighted]:bg-surface-2",
        "data-[selected]:bg-surface-2/85 data-[selected]:font-medium",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:hover:bg-transparent",
      )}
    />
  );
}

export type ListboxItemIndicatorProps = ComponentProps<typeof UiListboxItemIndicator>;

/** Animated check indicator rendered on selected `ListboxItem` rows. */
export function ListboxItemIndicator({
  className,
  children,
  ...props
}: ListboxItemIndicatorProps) {
  return (
    <UiListboxItemIndicator
      {...props}
      className={withClasses(
        className,
        "ml-auto inline-flex shrink-0 items-center justify-center text-fader-accent",
        "[scale:1] opacity-100 transition-[opacity,scale] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)]",
        "data-starting-style:opacity-0 data-starting-style:[scale:0.6]",
        "data-ending-style:opacity-0 data-ending-style:[scale:0.6] data-ending-style:duration-100",
        "motion-reduce:transition-none motion-reduce:[scale:1]!",
      )}
    >
      {children ?? <Check className="size-4" aria-hidden="true" />}
    </UiListboxItemIndicator>
  );
}

export type ListboxItemIconProps = ComponentProps<typeof UiListboxItemIcon>;

/** Decorative leading icon slot inside `ListboxItem`, skipped by screen readers and typeahead. */
export function ListboxItemIcon({ className, ...props }: ListboxItemIconProps) {
  return (
    <UiListboxItemIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex shrink-0 items-center justify-center text-muted-foreground [&>svg]:size-4 data-[mirror]:rtl:-scale-x-100",
      )}
    />
  );
}

export type ListboxGroupProps = ComponentProps<typeof UiListboxGroup>;

/** Groups related `ListboxItem` entries under a shared `ListboxGroupLabel`. */
export function ListboxGroup({ className, ...props }: ListboxGroupProps) {
  return <UiListboxGroup {...props} className={withClasses(className, "flex flex-col gap-0.5 py-0.5")} />;
}

export type ListboxGroupLabelProps = ComponentProps<typeof UiListboxGroupLabel>;

/** Accessible section heading inside a `ListboxGroup`. */
export function ListboxGroupLabel({ className, ...props }: ListboxGroupLabelProps) {
  return (
    <UiListboxGroupLabel
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
      )}
    />
  );
}

export type ListboxSeparatorProps = ComponentProps<typeof UiListboxSeparator>;

/** Visual divider between groups of options inside `Listbox`. */
export function ListboxSeparator({ className, ...props }: ListboxSeparatorProps) {
  return <UiListboxSeparator {...props} className={withClasses(className, "my-1 h-px bg-border")} />;
}

/** The rows of `Listbox items`, drawn with the same parts an app composes by hand. */
function ListboxDataRows<T>({ items }: { items: ListData<T> }) {
  return items.map((entry, index) => {
    if (typeof entry === "object" && entry !== null && "type" in entry) {
      if (entry.type === "separator") {
        // biome-ignore lint/suspicious/noArrayIndexKey: a separator has no identity of its own
        return <ListboxSeparator key={`separator-${index}`} />;
      }
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: a group may have no label
        <ListboxGroup key={`group-${index}`}>
          {entry.label ? <ListboxGroupLabel>{entry.label}</ListboxGroupLabel> : null}
          <ListboxDataRows<T> items={entry.items} />
        </ListboxGroup>
      );
    }
    const item = typeof entry === "string" ? { value: entry, label: entry } : entry;
    return (
      <ListboxItem<T>
        key={typeof item.value === "string" ? item.value : index}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
      >
        {item.label}
        <ListboxItemIndicator />
      </ListboxItem>
    );
  });
}
